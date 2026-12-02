import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  HttpCode,
  Inject,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { FLAGS } from '@vybe/shared';
import type { Request } from 'express';
import { LocalStorageProvider } from '../../adapters/storage/local-storage.provider';
import { STORAGE_ADAPTER, StorageAdapter } from '../../adapters/storage/storage.adapter';
import type { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser, Public } from '../../common/auth/decorators';
import { RequireFlag } from '../flags/require-flag.guard';
import { CompleteUploadDto, LocalUploadQuery, RequestUploadDto } from './dto/media.dto';
import { MAX_UPLOAD_BYTES, MediaService } from './media.service';

@Controller()
export class MediaController {
  constructor(
    private readonly media: MediaService,
    @Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter,
  ) {}

  /** Signed upload URL for any image the user is about to attach. */
  @Post('media/uploads')
  requestUpload(@CurrentUser() user: AuthUser, @Body() dto: RequestUploadDto) {
    return this.media.requestUpload(user.id, dto);
  }

  @RequireFlag(FLAGS.BIZ_PANEL)
  @Post('biz/:id/media')
  add(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: CompleteUploadDto) {
    return this.media.addBusinessMedia(id, user, dto.key, dto.setAsCover);
  }

  @RequireFlag(FLAGS.BIZ_PANEL)
  @Delete('biz/:id/media/:mediaId')
  @HttpCode(204)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('mediaId') mediaId: string,
  ) {
    return this.media.removeBusinessMedia(id, mediaId, user);
  }

  /** Target of signed uploads when STORAGE_PROVIDER=local (dev). Auth = signature. */
  @Public()
  @Put('media/local/:key')
  @HttpCode(204)
  async localUpload(
    @Param('key') key: string,
    @Query() q: LocalUploadQuery,
    @Req() req: Request,
  ): Promise<void> {
    if (!(this.storage instanceof LocalStorageProvider)) throw new NotFoundException();
    const contentType = req.headers['content-type'] ?? '';
    if (!this.storage.verify(key, Number(q.exp), contentType, q.sig))
      throw new ForbiddenException('Bad signature');
    const body = req.body as unknown;
    if (!Buffer.isBuffer(body) || body.length === 0 || body.length > MAX_UPLOAD_BYTES) {
      throw new ForbiddenException('Invalid upload body');
    }
    await this.storage.putObject(key, body, contentType);
  }
}
