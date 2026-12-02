import { createHash } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { FeatureFlag } from '@prisma/client';
import { FLAG_DESCRIPTIONS, FlagKey, ResolvedFlags } from '@vybe/shared';
import { PrismaService } from '../../infra/prisma.service';
import type { UpsertFlagDto } from './dto/upsert-flag.dto';

export interface FlagContext {
  userId?: string;
  anonId?: string;
  city?: string;
  tier?: string;
}

const CACHE_MS = 5_000;

/**
 * Feature flags. A flag is on for a request when it is enabled, the city/tier targets match
 * (empty = all) and the user falls inside the rollout percentage (stable hash of key + id).
 */
@Injectable()
export class FlagsService {
  private cache: { at: number; flags: Map<string, FeatureFlag> } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  private async all(): Promise<Map<string, FeatureFlag>> {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.flags;
    const rows = await this.prisma.featureFlag.findMany();
    this.cache = { at: Date.now(), flags: new Map(rows.map((f) => [f.key, f])) };
    return this.cache.flags;
  }

  invalidate(): void {
    this.cache = null;
  }

  static bucket(key: string, id: string): number {
    return createHash('sha1').update(`${key}:${id}`).digest().readUInt32BE(0) % 100;
  }

  static evaluate(flag: FeatureFlag | undefined, ctx: FlagContext): boolean {
    if (!flag?.enabled) return false;
    if (flag.cities.length && (!ctx.city || !flag.cities.includes(ctx.city))) return false;
    if (flag.tiers.length && !flag.tiers.includes(ctx.tier ?? 'FREE')) return false;
    if (flag.rollout >= 100) return true;
    if (flag.rollout <= 0) return false;
    const id = ctx.userId ?? ctx.anonId;
    return id ? FlagsService.bucket(flag.key, id) < flag.rollout : false;
  }

  async isEnabled(key: FlagKey | string, ctx: FlagContext = {}): Promise<boolean> {
    return FlagsService.evaluate((await this.all()).get(key), ctx);
  }

  async resolveAll(ctx: FlagContext): Promise<ResolvedFlags> {
    const flags = await this.all();
    const out: ResolvedFlags = {};
    for (const key of Object.keys(FLAG_DESCRIPTIONS))
      out[key] = FlagsService.evaluate(flags.get(key), ctx);
    for (const [key, f] of flags) out[key] = FlagsService.evaluate(f, ctx);
    return out;
  }

  // --- admin ---
  async list(): Promise<Array<FeatureFlag & { known: boolean }>> {
    const rows = await this.prisma.featureFlag.findMany({ orderBy: { key: 'asc' } });
    const byKey = new Map(rows.map((r) => [r.key, r]));
    // Show known flags even before they exist in the DB (as OFF).
    for (const [key, description] of Object.entries(FLAG_DESCRIPTIONS)) {
      if (!byKey.has(key)) {
        byKey.set(key, {
          key,
          description,
          enabled: false,
          rollout: 0,
          cities: [],
          tiers: [],
          updatedAt: new Date(0),
        });
      }
    }
    return [...byKey.values()]
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((f) => ({ ...f, known: f.key in FLAG_DESCRIPTIONS }));
  }

  async upsert(key: string, dto: UpsertFlagDto): Promise<FeatureFlag> {
    const data = {
      enabled: dto.enabled,
      rollout: dto.rollout,
      cities: dto.cities,
      tiers: dto.tiers,
      description: dto.description,
    };
    const flag = await this.prisma.featureFlag.upsert({
      where: { key },
      create: { key, ...data, description: dto.description ?? FLAG_DESCRIPTIONS[key as FlagKey] },
      update: data,
    });
    this.invalidate();
    return flag;
  }

  async remove(key: string): Promise<void> {
    const res = await this.prisma.featureFlag.deleteMany({ where: { key } });
    if (!res.count) throw new NotFoundException();
    this.invalidate();
  }
}
