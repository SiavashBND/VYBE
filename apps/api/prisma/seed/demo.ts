import { PriceLevel, PrismaClient, Role } from '@prisma/client';
import { FLAG_DESCRIPTIONS } from '@vybe/shared';

/**
 * Demo / staging data (fictional places). Never run in production.
 * Idempotent: keyed by slug / phone.
 */
type H = Array<[string, string]>;
const everyday = (h: H) => ({ sat: h, sun: h, mon: h, tue: h, wed: h, thu: h, fri: h });

const PLACES: Array<{
  slug: string;
  name: string;
  cat: string;
  area: string;
  lat: number;
  lng: number;
  price: PriceLevel;
  tags: string[];
  hours: Record<string, H>;
  description: string;
  instagram?: string;
  bookingUrl?: string;
  services?: Array<{ title: string; priceFrom?: number; priceTo?: number; durationMin?: number }>;
}> = [
  {
    slug: 'cafe-rooz',
    name: 'کافه روز',
    cat: 'food-dining',
    area: 'karimkhan',
    lat: 35.7128,
    lng: 51.4153,
    price: 'MID',
    tags: ['with:friends', 'with:date', 'with:solo', 'coffee'],
    hours: everyday([['08:00', '23:30']]),
    description:
      'قهوه‌ی تازه‌دم، کیک خونگی و یه حیاط کوچیک پر از گلدون. جای خوبیه برای یه گپ طولانی.',
    instagram: 'cafe.rooz',
    bookingUrl: 'https://example.com/book/cafe-rooz',
    services: [{ title: 'برانچ آخر هفته', priceFrom: 450_000, priceTo: 650_000 }],
  },
  {
    slug: 'nooneh-bakery',
    name: 'نونه',
    cat: 'food-dining',
    area: 'tajrish',
    lat: 35.8045,
    lng: 51.4339,
    price: 'LOW',
    tags: ['with:solo', 'with:family', 'coffee'],
    hours: everyday([['07:00', '21:00']]),
    description: 'نون و شیرینی تازه از تنور، با یه فنجون قهوه‌ی ساده و خوب.',
  },
  {
    slug: 'sofreh-house',
    name: 'خونه سفره',
    cat: 'food-dining',
    area: 'jordan',
    lat: 35.7728,
    lng: 51.4185,
    price: 'HIGH',
    tags: ['with:date', 'with:family', 'with:group'],
    hours: everyday([
      ['12:00', '16:00'],
      ['19:00', '00:30'],
    ]),
    description: 'غذای ایرانی با یه حال‌وهوای تازه؛ منوی فصلی و نون داغ.',
    bookingUrl: 'https://example.com/book/sofreh',
  },
  {
    slug: 'midnight-burger',
    name: 'برگر نیمه‌شب',
    cat: 'food-dining',
    area: 'valiasr',
    lat: 35.7563,
    lng: 51.4108,
    price: 'MID',
    tags: ['with:friends', 'with:group', 'late'],
    hours: everyday([['18:00', '02:00']]),
    description: 'برگرهای دودی، سیب‌زمینی دوبار سرخ‌شده و تا دیروقت باز.',
  },
  {
    slug: 'dice-board-cafe',
    name: 'کافه تاس',
    cat: 'events-social',
    area: 'enghelab',
    lat: 35.7009,
    lng: 51.3913,
    price: 'LOW',
    tags: ['with:friends', 'with:group', 'board-games'],
    hours: everyday([['14:00', '23:00']]),
    description: 'بیش از ۲۰۰ بردگیم، میزبان‌هایی که بازی یادت می‌دن و شب‌های مافیا.',
    services: [{ title: 'میز بازی (هر نفر)', priceFrom: 150_000, durationMin: 180 }],
  },
  {
    slug: 'open-mic-house',
    name: 'خونه‌ی اوپن‌مایک',
    cat: 'events-social',
    area: 'karimkhan',
    lat: 35.7139,
    lng: 51.4201,
    price: 'LOW',
    tags: ['with:friends', 'with:solo', 'standup'],
    hours: { wed: [['19:00', '23:00']], thu: [['19:00', '23:30']], fri: [['18:00', '23:30']] },
    description: 'هر هفته شب‌های اوپن‌مایک: استندآپ، شعر و موسیقی. اسمتو بنویس و برو بالا!',
  },
  {
    slug: 'workshop-loft',
    name: 'لافت کارگاه',
    cat: 'events-social',
    area: 'shahrak-gharb',
    lat: 35.7579,
    lng: 51.3714,
    price: 'MID',
    tags: ['with:friends', 'with:date', 'workshops'],
    hours: everyday([['10:00', '21:00']]),
    description: 'کارگاه‌های یه‌روزه: سفال، شمع‌سازی، عکاسی با موبایل.',
    services: [
      { title: 'کارگاه سفال', priceFrom: 900_000, durationMin: 150 },
      { title: 'کارگاه شمع‌سازی', priceFrom: 600_000, durationMin: 120 },
    ],
  },
  {
    slug: 'boulder-box',
    name: 'بولدر باکس',
    cat: 'sports-lifestyle',
    area: 'vanak',
    lat: 35.7575,
    lng: 51.4096,
    price: 'MID',
    tags: ['with:friends', 'with:solo', 'climbing'],
    hours: everyday([['09:00', '22:00']]),
    description: 'سالن بولدرینگ با مسیرهای تازه هر دو هفته. کفش اجاره‌ای داریم!',
    bookingUrl: 'https://example.com/book/boulder-box',
    services: [
      { title: 'جلسه‌ی آزاد', priceFrom: 350_000, durationMin: 120 },
      { title: 'کلاس مقدماتی', priceFrom: 700_000, durationMin: 90 },
    ],
  },
  {
    slug: 'sunrise-yoga',
    name: 'یوگای طلوع',
    cat: 'sports-lifestyle',
    area: 'niavaran',
    lat: 35.8138,
    lng: 51.4697,
    price: 'MID',
    tags: ['with:solo', 'with:friends', 'yoga'],
    hours: everyday([
      ['06:00', '12:00'],
      ['17:00', '21:00'],
    ]),
    description: 'یوگای صبحگاهی رو به کوه، برای همه‌ی سطح‌ها.',
    services: [{ title: 'کلاس تک‌جلسه', priceFrom: 400_000, durationMin: 75 }],
  },
  {
    slug: 'park-runners',
    name: 'دوندگان پارک',
    cat: 'sports-lifestyle',
    area: 'shahrak-gharb',
    lat: 35.7612,
    lng: 51.3651,
    price: 'LOW',
    tags: ['with:friends', 'with:solo', 'with:group', 'running'],
    hours: { fri: [['07:00', '10:00']], tue: [['18:30', '20:30']] },
    description: 'دویدن گروهی رایگان، ۵ کیلومتر، هر جمعه صبح. فقط بیا!',
  },
];

const OWNER_PHONE = '09121111111';
const ADMIN_PHONE = '09120000000';
const FRIENDS = ['09123330001', '09123330002', '09123330003', '09123330004', '09123330005'];

export async function seedDemo(prisma: PrismaClient): Promise<void> {
  const city = await prisma.city.findUniqueOrThrow({ where: { slug: 'tehran' } });
  const areas = new Map(
    (await prisma.area.findMany({ where: { cityId: city.id } })).map((a) => [a.slug, a.id]),
  );
  const cats = new Map((await prisma.category.findMany()).map((c) => [c.slug, c.id]));

  await prisma.user.upsert({
    where: { phone: ADMIN_PHONE },
    create: { phone: ADMIN_PHONE, name: 'ادمین وایب', role: Role.ADMIN, cityId: city.id },
    update: { role: Role.ADMIN },
  });
  const owner = await prisma.user.upsert({
    where: { phone: OWNER_PHONE },
    create: {
      phone: OWNER_PHONE,
      name: 'مریم صاحب‌کافه',
      role: Role.BUSINESS_OWNER,
      cityId: city.id,
    },
    update: {},
  });

  const ids = new Map<string, string>();
  for (const p of PLACES) {
    const data = {
      name: p.name,
      description: p.description,
      categoryId: cats.get(p.cat) ?? '',
      cityId: city.id,
      areaId: areas.get(p.area),
      lat: p.lat,
      lng: p.lng,
      priceLevel: p.price,
      tags: p.tags,
      openingHours: p.hours,
      instagram: p.instagram,
      bookingUrl: p.bookingUrl,
      phone: '02188776655',
      address: `تهران، ${p.area}`,
      status: 'APPROVED' as const,
    };
    const b = await prisma.business.upsert({
      where: { slug: p.slug },
      create: { slug: p.slug, ownerId: owner.id, ...data },
      update: data,
    });
    ids.set(p.slug, b.id);
    if (!(await prisma.service.count({ where: { businessId: b.id } }))) {
      for (const s of p.services ?? [])
        await prisma.service.create({ data: { businessId: b.id, ...s } });
    }
  }
  // A pending business for the admin approval queue.
  await prisma.business.upsert({
    where: { slug: 'new-tea-house' },
    create: {
      slug: 'new-tea-house',
      name: 'چایخونه‌ی تازه',
      ownerId: owner.id,
      categoryId: cats.get('food-dining') ?? '',
      cityId: city.id,
      areaId: areas.get('enghelab'),
      status: 'PENDING',
    },
    update: {},
  });

  // Events: relative to now so "this week" is always populated.
  const day = 86400_000;
  const at = (days: number, hh: number) => {
    const d = new Date(Date.now() + days * day);
    d.setUTCHours(hh - 3, 30, 0, 0); // hh:00 Tehran ≈ (hh-3:30) UTC
    return d;
  };
  const events = [
    {
      key: 'mafia-night',
      title: 'شب مافیا',
      biz: 'dice-board-cafe',
      cat: 'events-social',
      starts: at(0, 20),
      price: 200_000,
      capacity: 24,
      tags: ['with:friends', 'with:group'],
    },
    {
      key: 'open-mic',
      title: 'اوپن‌مایک پنجشنبه',
      biz: 'open-mic-house',
      cat: 'events-social',
      starts: at(2, 20),
      price: 0,
      tags: ['with:friends', 'with:solo'],
    },
    {
      key: 'pottery',
      title: 'کارگاه سفال دونفره',
      biz: 'workshop-loft',
      cat: 'events-social',
      starts: at(3, 17),
      price: 1_600_000,
      capacity: 12,
      tags: ['with:date'],
    },
    {
      key: 'friday-run',
      title: 'دویدن جمعه صبح',
      biz: 'park-runners',
      cat: 'sports-lifestyle',
      starts: at(4, 7),
      price: 0,
      tags: ['with:friends', 'with:solo', 'with:group'],
    },
    {
      key: 'boulder-jam',
      title: 'بولدر جم ماهانه',
      biz: 'boulder-box',
      cat: 'sports-lifestyle',
      starts: at(5, 18),
      price: 400_000,
      capacity: 40,
      tags: ['with:friends'],
    },
  ];
  for (const e of events) {
    const businessId = ids.get(e.biz);
    const existing = await prisma.event.findFirst({ where: { businessId, title: e.title } });
    const data = {
      title: e.title,
      businessId,
      categoryId: cats.get(e.cat) ?? '',
      cityId: city.id,
      startsAt: e.starts,
      endsAt: new Date(e.starts.getTime() + 3 * 3600_000),
      priceFrom: e.price,
      capacity: e.capacity,
      tags: e.tags,
      status: 'PUBLISHED' as const,
      venueName: PLACES.find((p) => p.slug === e.biz)?.name,
      lat: PLACES.find((p) => p.slug === e.biz)?.lat,
      lng: PLACES.find((p) => p.slug === e.biz)?.lng,
      description: 'بیا که خوش می‌گذره! جزئیات و بلیت از لینک خود برگزارکننده.',
      ticketUrl: 'https://example.com/tickets',
    };
    if (existing) await prisma.event.update({ where: { id: existing.id }, data });
    else await prisma.event.create({ data });
  }

  // Home sections (admin-curated).
  await prisma.homeSection.deleteMany({ where: { cityId: city.id } });
  const pick = (slugs: string[]) =>
    slugs.map((s) => ({ targetType: 'BUSINESS', targetId: ids.get(s) ?? '' }));
  await prisma.homeSection.createMany({
    data: [
      {
        cityId: city.id,
        title: 'امشب چی؟ انتخاب‌های ما',
        type: 'curated_list',
        order: 1,
        items: pick([
          'cafe-rooz',
          'dice-board-cafe',
          'midnight-burger',
          'boulder-box',
          'sofreh-house',
          'workshop-loft',
        ]),
      },
      { cityId: city.id, title: 'این هفته', type: 'this_week', order: 2, items: [] },
      { cityId: city.id, title: 'نزدیکت', type: 'near_me', order: 3, items: [] },
      { cityId: city.id, title: 'داغ این روزها', type: 'trending', order: 4, items: [] },
    ],
  });

  // Founding partner + one labelled featured placement.
  const featuredBiz = ids.get('boulder-box') ?? '';
  await prisma.business.update({ where: { id: featuredBiz }, data: { isFoundingPartner: true } });
  const plus = await prisma.plan.findUniqueOrThrow({
    where: { subscriberType_tier: { subscriberType: 'BUSINESS', tier: 'PLUS' } },
  });
  if (
    !(await prisma.subscription.count({ where: { subscriberId: featuredBiz, status: 'ACTIVE' } }))
  ) {
    await prisma.subscription.create({
      data: {
        subscriberType: 'BUSINESS',
        subscriberId: featuredBiz,
        planId: plus.id,
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 90 * day),
        source: 'founding_partner',
      },
    });
  }
  await prisma.campaign.deleteMany({ where: { businessId: featuredBiz } });
  await prisma.campaign.create({
    data: {
      businessId: featuredBiz,
      placement: 'home_featured',
      cityId: city.id,
      startsAt: new Date(Date.now() - day),
      endsAt: new Date(Date.now() + 30 * day),
    },
  });

  // Real check-ins from demo friends (drives "n نفر این هفته رفتن" honestly from data).
  const visits: Record<string, number> = {
    'cafe-rooz': 4,
    'dice-board-cafe': 3,
    'boulder-box': 5,
    'midnight-burger': 2,
  };
  for (const [i, phone] of FRIENDS.entries()) {
    const u = await prisma.user.upsert({
      where: { phone },
      create: {
        phone,
        name: ['سارا', 'امید', 'نگار', 'کیان', 'لیلا'][i],
        username: ['sara', 'omid', 'negar', 'kian', 'leila'][i],
        cityId: city.id,
      },
      update: {},
    });
    for (const [slug, n] of Object.entries(visits)) {
      if (i >= n) continue;
      const businessId = ids.get(slug) ?? '';
      if (await prisma.checkIn.count({ where: { userId: u.id, businessId } })) continue;
      const ci = await prisma.checkIn.create({
        data: { userId: u.id, businessId, createdAt: new Date(Date.now() - (i + 1) * 0.7 * day) },
      });
      const biz = PLACES.find((p) => p.slug === slug);
      await prisma.passportEntry.create({
        data: {
          userId: u.id,
          businessId,
          categoryId: cats.get(biz?.cat ?? '') ?? '',
          title: biz?.name ?? slug,
          checkInId: ci.id,
          verified: true,
          rating: 4 + (i % 2),
          happenedAt: ci.createdAt,
          note: i === 0 ? 'دوباره میام!' : null,
        },
      });
      await prisma.analyticsEvent.create({
        data: { type: 'CHECKIN', userId: u.id, businessId, createdAt: ci.createdAt },
      });
    }
  }

  // Demo: every feature ON for 100% (staging/demo only).
  for (const [key, description] of Object.entries(FLAG_DESCRIPTIONS)) {
    await prisma.featureFlag.upsert({
      where: { key },
      create: { key, description, enabled: true, rollout: 100 },
      update: { enabled: true, rollout: 100 },
    });
  }
}
