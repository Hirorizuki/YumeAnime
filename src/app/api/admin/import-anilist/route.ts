import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import {
  cleanSynopsis,
  getAniListById,
  mapAniListFormat,
  mapAniListSeason,
  mapAniListStatus,
} from "@/lib/metadata/anilist";
import { z } from "zod";

const importSchema = z.object({
  anilistId: z.number().int().positive(),
  isTrending: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "MODERATOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "AniList ID tidak valid" }, { status: 400 });
    }

    const media = await getAniListById(parsed.data.anilistId);
    const baseSlug = slugify(media.title.english || media.title.romaji);
    const uniqueSlug = `${baseSlug}-${media.id}`;

    const releaseDate =
      media.startDate?.year && media.startDate?.month && media.startDate?.day
        ? new Date(media.startDate.year, media.startDate.month - 1, media.startDate.day)
        : null;

    const trailerUrl =
      media.trailer?.site === "youtube"
        ? `https://www.youtube.com/watch?v=${media.trailer.id}`
        : null;

    // Upsert Anime
    const anime = await prisma.anime.upsert({
      where: { anilistId: media.id },
      update: {
        titleRomaji: media.title.romaji,
        titleEnglish: media.title.english,
        titleJapanese: media.title.native,
        synopsis: cleanSynopsis(media.description),
        posterUrl: media.coverImage.extraLarge || media.coverImage.large,
        bannerUrl: media.bannerImage,
        trailerUrl,
        type: mapAniListFormat(media.format),
        status: mapAniListStatus(media.status),
        season: mapAniListSeason(media.season),
        releaseYear: media.seasonYear,
        releaseDate,
        totalEpisodes: media.episodes,
        duration: media.duration,
        averageScore: media.averageScore ? Number((media.averageScore / 10).toFixed(1)) : 0,
        popularity: media.popularity ?? 0,
        isTrending: parsed.data.isTrending,
        isFeatured: parsed.data.isFeatured,
      },
      create: {
        anilistId: media.id,
        malId: media.idMal,
        slug: uniqueSlug,
        titleRomaji: media.title.romaji,
        titleEnglish: media.title.english,
        titleJapanese: media.title.native,
        synopsis: cleanSynopsis(media.description),
        posterUrl: media.coverImage.extraLarge || media.coverImage.large,
        bannerUrl: media.bannerImage,
        trailerUrl,
        type: mapAniListFormat(media.format),
        status: mapAniListStatus(media.status),
        season: mapAniListSeason(media.season),
        releaseYear: media.seasonYear,
        releaseDate,
        totalEpisodes: media.episodes,
        duration: media.duration,
        averageScore: media.averageScore ? Number((media.averageScore / 10).toFixed(1)) : 0,
        popularity: media.popularity ?? 0,
        isTrending: parsed.data.isTrending,
        isFeatured: parsed.data.isFeatured,
      },
    });

    // Sinkronisasi Genres
    for (const genreName of media.genres) {
      const gSlug = slugify(genreName);
      const genre = await prisma.genre.upsert({
        where: { slug: gSlug },
        update: {},
        create: { name: genreName, slug: gSlug },
      });
      await prisma.animeGenre.upsert({
        where: { animeId_genreId: { animeId: anime.id, genreId: genre.id } },
        update: {},
        create: { animeId: anime.id, genreId: genre.id },
      });
    }

    // Sinkronisasi Studios
    for (const edge of media.studios.edges) {
      const sSlug = slugify(edge.node.name);
      const studio = await prisma.studio.upsert({
        where: { slug: sSlug },
        update: {},
        create: { name: edge.node.name, slug: sSlug },
      });
      await prisma.animeStudio.upsert({
        where: { animeId_studioId: { animeId: anime.id, studioId: studio.id } },
        update: { isMain: edge.isMain },
        create: { animeId: anime.id, studioId: studio.id, isMain: edge.isMain },
      });
    }

    // Audit Log
    await prisma.adminLog.create({
      data: {
        adminId: session.user.id,
        action: "IMPORT_ANILIST",
        entityType: "ANIME",
        entityId: anime.id,
        details: { anilistId: media.id, title: anime.titleRomaji },
      },
    });

    return NextResponse.json({ message: "Anime berhasil di-import", anime }, { status: 201 });
  } catch (error) {
    console.error("[IMPORT_ANILIST_ERROR]", error);
    return NextResponse.json({ error: "Gagal meng-import dari AniList" }, { status: 500 });
  }
}
