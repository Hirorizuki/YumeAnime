import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { auth } from "@/lib/auth/auth";
import { AnimeDetailClient } from "@/components/anime/AnimeDetailClient";

interface AnimeDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: AnimeDetailPageProps) {
  const { slug } = await params;
  const anime = await prisma.anime.findUnique({
    where: { slug },
    select: { titleEnglish: true, titleRomaji: true, synopsis: true, posterUrl: true },
  });

  if (!anime) return { title: "Anime Not Found" };
  const title = anime.titleEnglish || anime.titleRomaji;

  return {
    title,
    description: anime.synopsis?.slice(0, 160),
    openGraph: {
      title,
      description: anime.synopsis?.slice(0, 160),
      images: [anime.posterUrl],
    },
  };
}

export default async function AnimeDetailPage({ params }: AnimeDetailPageProps) {
  const { slug } = await params;
  const session = await auth();

  const anime = await prisma.anime.findUnique({
    where: { slug },
    include: {
      genres: { include: { genre: true } },
      studios: { include: { studio: true } },
      episodes: { orderBy: { number: "asc" } },
      comments: {
        where: { isHidden: false },
        orderBy: { createdAt: "desc" },
        take: 25,
        include: {
          user: { select: { name: true, username: true } },
        },
      },
    },
  });

  if (!anime) notFound();

  const genreIds = anime.genres.map((g) => g.genreId);

  const [relatedAnime, watchlistEntry, favoriteEntry, watchedProgress] = await Promise.all([
    prisma.anime.findMany({
      where: {
        id: { not: anime.id },
        ...(genreIds.length > 0 && {
          genres: { some: { genreId: { in: genreIds } } },
        }),
      },
      orderBy: { popularity: "desc" },
      take: 6,
    }),
    session?.user?.id
      ? prisma.watchlist.findUnique({
          where: { userId_animeId: { userId: session.user.id, animeId: anime.id } },
        })
      : null,
    session?.user?.id
      ? prisma.favorite.findUnique({
          where: { userId_animeId: { userId: session.user.id, animeId: anime.id } },
        })
      : null,
    session?.user?.id
      ? prisma.watchProgress.findMany({
          where: { userId: session.user.id, animeId: anime.id, isCompleted: true },
          select: { episodeId: true },
        })
      : [],
  ]);

  return (
    <AnimeDetailClient
      anime={{
        ...anime,
        genres: anime.genres.map((g) => ({ name: g.genre.name, slug: g.genre.slug })),
        studios: anime.studios.map((s) => ({ name: s.studio.name })),
      }}
      episodes={anime.episodes}
      relatedAnime={relatedAnime}
      initialComments={anime.comments.map((c) => ({
        id: c.id,
        content: c.content,
        createdAt: c.createdAt.toISOString(),
        user: c.user,
      }))}
      initialWatchlist={!!watchlistEntry}
      initialFavorite={!!favoriteEntry}
      watchedEpisodeIds={watchedProgress.map((w) => w.episodeId)}
      isLoggedIn={!!session?.user}
    />
  );
}
