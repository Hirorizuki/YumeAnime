import { PrismaClient, Role, AnimeStatus, AnimeType, AnimeSeason, VideoSourceType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding YUME ANIME database...");

  // 1. Create Default Admin & Demo User
  const adminPassword = await bcrypt.hash("AdminYume2026!", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@yumeanime.app" },
    update: {},
    create: {
      name: "Yume Administrator",
      username: "yume_admin",
      email: "admin@yumeanime.app",
      passwordHash: adminPassword,
      role: Role.ADMIN,
      emailVerified: new Date(),
    },
  });

  // 2. Seed Core Genres
  const genreList = [
    "Action",
    "Adventure",
    "Comedy",
    "Drama",
    "Fantasy",
    "Horror",
    "Mystery",
    "Psychological",
    "Romance",
    "Sci-Fi",
    "Slice of Life",
    "Supernatural",
    "Thriller",
  ];

  const genreMap = new Map<string, string>();
  for (const name of genreList) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const genre = await prisma.genre.upsert({
      where: { slug },
      update: {},
      create: { name, slug },
    });
    genreMap.set(name, genre.id);
  }

  // 3. Seed Sample Studio
  const studio = await prisma.studio.upsert({
    where: { slug: "a-1-pictures" },
    update: {},
    create: { name: "A-1 Pictures", slug: "a-1-pictures" },
  });

  // 4. Seed Sample Anime (Untuk tampilan awal Hero & Catalog)
  const sampleAnime = await prisma.anime.upsert({
    where: { slug: "solo-leveling-demo" },
    update: {},
    create: {
      anilistId: 151807,
      slug: "solo-leveling-demo",
      titleRomaji: "Ore dake Level Up na Ken",
      titleEnglish: "Solo Leveling",
      titleJapanese: "俺だけレベルアップな件",
      synopsis:
        "Di dunia di mana para Hunter manusia harus bertarung melawan monster mematikan untuk melindungi umat manusia, Sung Jinwoo—hunter terlemah—mendapatkan kekuatan misterius bernama System yang memungkinkannya naik level tanpa batas.",
      posterUrl: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx151807-m1gX3iwfIsLu.png",
      bannerUrl: "https://s4.anilist.co/file/anilistcdn/media/anime/banner/151807-37Qy92276456.jpg",
      type: AnimeType.TV,
      status: AnimeStatus.COMPLETED,
      season: AnimeSeason.WINTER,
      releaseYear: 2024,
      totalEpisodes: 12,
      duration: 24,
      averageScore: 8.7,
      ratingCount: 1250,
      popularity: 95000,
      isTrending: true,
      isFeatured: true,
      genres: {
        create: [
          { genreId: genreMap.get("Action")! },
          { genreId: genreMap.get("Adventure")! },
          { genreId: genreMap.get("Fantasy")! },
        ],
      },
      studios: {
        create: [{ studioId: studio.id, isMain: true }],
      },
    },
  });

  // 5. Seed Sample Episode + Open-Source Test HLS Stream (Mux Test Stream)
  const episode1 = await prisma.episode.upsert({
    where: {
      animeId_number: {
        animeId: sampleAnime.id,
        number: 1,
      },
    },
    update: {},
    create: {
      animeId: sampleAnime.id,
      number: 1,
      title: "I'm Used to It",
      thumbnailUrl: sampleAnime.bannerUrl,
      duration: 1440,
      airedAt: new Date("2024-01-07T00:00:00Z"),
    },
  });

  await prisma.videoSource.createMany({
    skipDuplicates: true,
    data: [
      {
        episodeId: episode1.id,
        serverName: "Yume Stream 1 (HLS)",
        quality: "1080p",
        type: VideoSourceType.HLS,
        url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        isDefault: true,
      },
    ],
  });

  // 6. Seed Hero Banner
  await prisma.banner.createMany({
    skipDuplicates: true,
    data: [
      {
        animeId: sampleAnime.id,
        title: "Solo Leveling",
        subtitle: "Action • Adventure • Fantasy",
        imageUrl: sampleAnime.bannerUrl!,
        ctaText: "Watch Now",
        ctaLink: `/anime/${sampleAnime.slug}`,
        sortOrder: 1,
        isActive: true,
      },
    ],
  });

  console.log("Seed selesai! Admin login:", admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
