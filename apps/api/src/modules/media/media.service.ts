import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { encode } from 'blurhash';
import sharp from 'sharp';
import { STORAGE_ADAPTER, StorageAdapter } from '../../adapters/storage/storage.adapter';
import type { AuthUser } from '../../common/auth/auth.types';
import { PrismaService } from '../../infra/prisma.service';
import { BusinessesService } from '../businesses/businesses.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { ENTITLEMENTS } from '@vybe/shared';
import type { RequestUploadDto } from './dto/media.dto';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const WIDTHS = [320, 768, 1440] as const;
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export interface ProcessedImage {
  url: string;
  width: number;
  height: number;
  blurhash: string;
  variants: Record<string, string>;
  key: string;
}

/** Signed uploads + image processing (responsive WebP variants + blurhash placeholder). */
@Injectable()
export class MediaService {
  constructor(
    @Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter,
    private readonly prisma: PrismaService,
    private readonly businesses: BusinessesService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  /** Signed URL for the client to PUT the original into `uploads/{userId}/…`. */
  requestUpload(userId: string, dto: RequestUploadDto) {
    const key = `uploads/${userId}/${randomUUID()}.${EXT[dto.contentType]}`;
    return this.storage.getSignedUploadUrl(key, dto.contentType);
  }

  assertOwnUpload(userId: string, key: string): void {
    if (!key.startsWith(`uploads/${userId}/`)) throw new ForbiddenException('Not your upload');
  }

  async processImage(key: string): Promise<ProcessedImage> {
    let original: Buffer;
    try {
      original = await this.storage.getObject(key);
    } catch {
      throw new BadRequestException({ code: 'UPLOAD_MISSING', message: 'Upload the file first' });
    }
    if (original.length > MAX_UPLOAD_BYTES)
      throw new BadRequestException({ code: 'FILE_TOO_LARGE', message: 'Max 10MB' });
    const img = sharp(original, { failOn: 'error' }).rotate();
    const meta = await img.metadata().catch(() => null);
    if (!meta?.width || !meta.height)
      throw new BadRequestException({ code: 'NOT_AN_IMAGE', message: 'Unsupported image' });

    const id = randomUUID();
    const variants: Record<string, string> = {};
    for (const w of WIDTHS) {
      const buf = await img
        .clone()
        .resize({ width: Math.min(w, meta.width), withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      variants[String(w)] = await this.storage.putObject(
        `media/${id}/${w}.webp`,
        buf,
        'image/webp',
      );
    }
    const { data, info } = await img
      .clone()
      .resize(32, 32, { fit: 'inside' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const blurhash = encode(new Uint8ClampedArray(data), info.width, info.height, 4, 3);
    await this.storage.delete(key).catch(() => undefined);
    // Orientation-corrected dimensions.
    const rotated = (meta.orientation ?? 1) >= 5;
    return {
      key: `media/${id}`,
      url: variants['768'] ?? Object.values(variants)[0] ?? '',
      width: rotated ? meta.height : meta.width,
      height: rotated ? meta.width : meta.height,
      blurhash,
      variants,
    };
  }

  async addBusinessMedia(businessId: string, user: AuthUser, key: string, setAsCover = false) {
    this.assertOwnUpload(user.id, key);
    await this.businesses.getOwned(businessId, user);
    const limit = await this.subscriptions.entitlement<number>(
      { type: 'BUSINESS', id: businessId },
      ENTITLEMENTS.BIZ_GALLERY_LIMIT,
    );
    const count = await this.prisma.media.count({ where: { businessId } });
    if (typeof limit === 'number' && count >= limit) {
      throw new ForbiddenException({
        code: 'GALLERY_LIMIT',
        message: `Your plan allows ${limit} photos`,
        details: { limit },
      });
    }
    const p = await this.processImage(key);
    const media = await this.prisma.media.create({
      data: {
        key: p.key,
        url: p.url,
        width: p.width,
        height: p.height,
        blurhash: p.blurhash,
        variants: p.variants,
        businessId,
        uploadedBy: user.id,
      },
    });
    if (setAsCover)
      await this.businesses.setCover(businessId, p.variants['1440'] ?? p.url, p.blurhash);
    return media;
  }

  async removeBusinessMedia(businessId: string, id: string, user: AuthUser) {
    await this.businesses.getOwned(businessId, user);
    const m = await this.prisma.media.findFirst({ where: { id, businessId } });
    if (!m) throw new NotFoundException();
    await this.prisma.media.delete({ where: { id } });
    for (const w of WIDTHS) await this.storage.delete(`${m.key}/${w}.webp`).catch(() => undefined);
  }
}
