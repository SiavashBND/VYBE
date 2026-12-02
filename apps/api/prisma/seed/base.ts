import { PlanTier, Prisma, PrismaClient, SubscriberType } from '@prisma/client';
import { FLAG_DESCRIPTIONS } from '@vybe/shared';

/**
 * Base catalog (safe for every environment; idempotent).
 * Launch city/areas and plan prices are PLACEHOLDERS until decided (BUILD_SPEC Part 10).
 */
export const CATEGORIES = [
  { slug: 'food-dining', name: 'غذا و کافه', icon: '☕', order: 1, enabled: true },
  { slug: 'events-social', name: 'رویداد و دورهمی', icon: '🎉', order: 2, enabled: true },
  { slug: 'sports-lifestyle', name: 'ورزش و سبک زندگی', icon: '🧗', order: 3, enabled: true },
  { slug: 'music-live', name: 'موسیقی و اجرای زنده', icon: '🎸', order: 4, enabled: false },
  { slug: 'art-culture', name: 'هنر و فرهنگ', icon: '🎨', order: 5, enabled: false },
  { slug: 'travel-adventure', name: 'سفر و ماجراجویی', icon: '🏔️', order: 6, enabled: false },
  { slug: 'beauty-selfcare', name: 'زیبایی و مراقبت', icon: '💆', order: 7, enabled: false },
];

export const CITIES = [
  {
    slug: 'tehran',
    name: 'تهران',
    enabled: true,
    lat: 35.6997,
    lng: 51.338,
    areas: [
      ['vanak', 'ونک'],
      ['tajrish', 'تجریش'],
      ['enghelab', 'انقلاب'],
      ['karimkhan', 'کریمخان'],
      ['shahrak-gharb', 'شهرک غرب'],
      ['valiasr', 'ولیعصر'],
      ['jordan', 'جردن'],
      ['niavaran', 'نیاوران'],
    ],
  },
  { slug: 'shiraz', name: 'شیراز', enabled: false, lat: 29.5918, lng: 52.5837, areas: [] },
  { slug: 'isfahan', name: 'اصفهان', enabled: false, lat: 32.6539, lng: 51.666, areas: [] },
] as const;

export const INTERESTS = [
  ['coffee', 'قهوه‌ی خوب'],
  ['brunch', 'برانچ'],
  ['street-food', 'غذای خیابونی'],
  ['board-games', 'بردگیم'],
  ['live-music', 'موسیقی زنده'],
  ['climbing', 'صخره‌نوردی'],
  ['yoga', 'یوگا'],
  ['running', 'دویدن'],
  ['workshops', 'کارگاه'],
  ['nightlife', 'شب‌گردی'],
  ['nature', 'طبیعت‌گردی'],
  ['standup', 'استندآپ'],
] as const;

type Ent = Record<string, Prisma.InputJsonValue>;
export const PLANS: Array<{
  type: SubscriberType;
  tier: PlanTier;
  name: string;
  entitlements: Ent;
}> = [
  {
    type: 'USER',
    tier: 'FREE',
    name: 'رایگان',
    entitlements: { 'planner.saved_limit': 200, 'planner.advanced': false },
  },
  {
    type: 'USER',
    tier: 'PLUS',
    name: 'پلاس',
    entitlements: { 'planner.saved_limit': 1000, 'planner.advanced': true },
  },
  {
    type: 'USER',
    tier: 'VIP',
    name: 'وی‌آی‌پی',
    entitlements: { 'planner.saved_limit': 5000, 'planner.advanced': true },
  },
  {
    type: 'BUSINESS',
    tier: 'FREE',
    name: 'رایگان',
    entitlements: { 'biz.analytics': 'basic', 'biz.featured_slots': 0, 'biz.gallery_limit': 6 },
  },
  {
    type: 'BUSINESS',
    tier: 'PLUS',
    name: 'بیزنس پلاس',
    entitlements: { 'biz.analytics': 'detailed', 'biz.featured_slots': 1, 'biz.gallery_limit': 30 },
  },
  {
    type: 'BUSINESS',
    tier: 'VIP',
    name: 'بیزنس وی‌آی‌پی',
    entitlements: {
      'biz.analytics': 'detailed',
      'biz.featured_slots': 3,
      'biz.gallery_limit': 100,
    },
  },
];

export const STAMPS = [
  {
    slug: 'first-step',
    name: 'قدم اول',
    description: 'اولین تجربه‌ت رو ثبت کردی',
    icon: '👣',
    rule: { type: 'count', count: 1 },
  },
  {
    slug: 'cafe-hopper',
    name: 'کافه‌گرد',
    description: '۵ کافه با QR',
    icon: '☕',
    rule: { type: 'count', count: 5, categorySlug: 'food-dining', verifiedOnly: true },
  },
  {
    slug: 'explorer',
    name: 'کاشف شهر',
    description: '۳ جای متفاوت با QR',
    icon: '🧭',
    rule: { type: 'distinct_businesses', count: 3 },
  },
  {
    slug: 'social-butterfly',
    name: 'اهل دورهمی',
    description: '۳ رویداد و دورهمی',
    icon: '🦋',
    rule: { type: 'count', count: 3, categorySlug: 'events-social' },
  },
  {
    slug: 'active-life',
    name: 'پرانرژی',
    description: '۵ تجربه‌ی ورزشی',
    icon: '⚡',
    rule: { type: 'count', count: 5, categorySlug: 'sports-lifestyle' },
  },
  {
    slug: 'ten-experiences',
    name: 'ده‌تایی',
    description: '۱۰ تجربه‌ی ثبت‌شده',
    icon: '🏅',
    rule: { type: 'count', count: 10 },
  },
] as const;

export async function seedBase(prisma: PrismaClient): Promise<void> {
  for (const c of CATEGORIES) {
    // Never flip `enabled` on re-seed: admins own that after launch.
    await prisma.category.upsert({
      where: { slug: c.slug },
      create: c,
      update: { name: c.name, icon: c.icon, order: c.order },
    });
  }
  for (const c of CITIES) {
    const { areas, ...city } = c;
    const row = await prisma.city.upsert({
      where: { slug: c.slug },
      create: city,
      update: { name: c.name, lat: c.lat, lng: c.lng },
    });
    for (const [slug, name] of areas) {
      await prisma.area.upsert({
        where: { cityId_slug: { cityId: row.id, slug } },
        create: { cityId: row.id, slug, name },
        update: { name },
      });
    }
  }
  for (const [slug, name] of INTERESTS) {
    await prisma.interest.upsert({ where: { slug }, create: { slug, name }, update: { name } });
  }
  for (const p of PLANS) {
    const plan = await prisma.plan.upsert({
      where: { subscriberType_tier: { subscriberType: p.type, tier: p.tier } },
      create: { subscriberType: p.type, tier: p.tier, name: p.name },
      update: { name: p.name },
    });
    for (const [key, value] of Object.entries(p.entitlements)) {
      // Keep admin-edited values: only create missing entitlements.
      await prisma.planEntitlement.upsert({
        where: { planId_key: { planId: plan.id, key } },
        create: { planId: plan.id, key, value },
        update: {},
      });
    }
  }
  for (const s of STAMPS) {
    await prisma.stamp.upsert({
      where: { slug: s.slug },
      create: {
        slug: s.slug,
        name: s.name,
        description: s.description,
        iconUrl: s.icon,
        rule: s.rule,
      },
      update: { name: s.name, description: s.description, iconUrl: s.icon },
    });
  }
  // Flags exist but stay OFF (default) — admins turn them on.
  for (const [key, description] of Object.entries(FLAG_DESCRIPTIONS)) {
    await prisma.featureFlag.upsert({
      where: { key },
      create: { key, description },
      update: { description },
    });
  }
}
