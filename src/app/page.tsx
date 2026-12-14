import Link from "next/link";
import Image from "next/image";
import { Play, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { auth } from "@/lib/auth/auth";
import { HeroBanner } from "@/components/anime/HeroBanner";
import { AnimeRowSection } from "@/components/anime/AnimeRowSection";
import { ComingSoonCard } from "@/components/anime/ComingSoonCard";
import { formatTime } from "@/lib/utils";

export const revalidate = 60; // ISR cache 60 detik agar super cepat di Vercel

export default async function HomePage() {
  const session = await auth();

  const [banners, trendingAnime, latestEpisodes, popularAnime, upcomingAnime, continueWatching, userReminders] =
    await Promise.all([
      prisma.banner.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        take: 5,
      }),
      prisma.anime.findMany({
        where: { isTrending: true },
        orderBy: { popularity: "desc" },
        take: 6,
      }),
      prisma.episode.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { anime: true },
      }),
      prisma.anime.findMany({
        orderBy: { averageScore: "desc" },
        take: 6,
      }),
      prisma.anime.findMany({
        where: { status: "UPCOMING" },
        orderBy: { popularity: "desc" },
        take: 3,
      }),
      session?.user?.id
        ? prisma.watchProgress.findMany({
            where: { userId: session.user.id, isCompleted: false },
            orderBy: { updatedAt: "desc" },
            take: 4,
            include: { anime: true, episode: true },
          })
        : Promise.resolve([]),
      session?.user?.id
        ? prisma.animeReminder.findMany({
            where: { userId: session.user.id },
            select: { animeId: true },
          })
        : Promise.resolve([]),
    ]);

  const remindedIds = new Set(userReminders.map((r) => r.animeId));

  // Fallback jika admin belum membuat banner khusus, ambil dari anime isFeatured
  const resolvedBanners =
    banners.length > 0
      ? banners
      : trendingAnime.slice(0, 3).map((a) => ({
          id: a.id,
          title: a.titleEnglish || a.titleRomaji,
          subtitle: `${a.type} • ${a.releaseYear ?? "2026"} • Score ${a.averageScore.toFixed(1)}`,
          imageUrl: a.bannerUrl || a.posterUrl,
          ctaText: "Watch Now",
          ctaLink: `/anime/${a.slug}`,
        }));

  return (
    <div className="pb-10">
      {/* 1. Hero Carousel */}
      <HeroBanner banners={resolvedBanners} />

      {/* 2. Continue Watching (Hanya tampil jika user login & punya riwayat belum selesai) */}
      {continueWatching.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              Continue Watching
            </h2>
            <Link
              href="/library?tab=history"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#9292A5] hover:text-[#9B5CFF]"
            >
              History <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {continueWatching.map((item) => {
              const title = item.anime.titleEnglish || item.anime.titleRomaji;
              const pct =
                item.durationSec > 0
                  ? Math.min(100, Math.round((item.progressSec / item.durationSec) * 100))
                  : 0;

              return (
                <Link
                  key={item.id}
                  href={`/watch/${item.anime.slug}/${item.episode.number}`}
                  className="group relative overflow-hidden rounded-2xl border border-[#232334] bg-[#12121B] p-3 transition hover:border-[#9B5CFF]/60"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-[#191926]">
                      <Image
                        src={
                          item.episode.thumbnailUrl ||
                          item.anime.bannerUrl ||
                          item.anime.posterUrl
                        }
                        alt={title}
                        fill
                        className="object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <Play className="h-5 w-5 fill-white text-white" />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-white group-hover:text-[#9B5CFF]">
                        {title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#9292A5]">
                        Episode {item.episode.number} • {formatTime(item.progressSec)}
                      </p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#232334]">
                        <div
                          className="h-full rounded-full bg-yume-gradient"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Trending Anime */}
      <AnimeRowSection
        title="Trending Anime"
        seeAllHref="/explore?sort=trending"
        items={trendingAnime}
      />

      {/* 4. Latest Episodes */}
      <AnimeRowSection
        title="Latest Episodes"
        seeAllHref="/explore?sort=latest"
        items={latestEpisodes.map((ep) => ({
          ...ep.anime,
          latestEpisodeNumber: ep.number,
        }))}
      />

      {/* 5. Top Rated Anime */}
      <AnimeRowSection
        title="Top Rated"
        seeAllHref="/explore?sort=rating"
        items={popularAnime}
      />

      {/* 6. Coming Soon (Set Reminder) */}
      {upcomingAnime.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              Coming Soon
            </h2>
            <Link
              href="/explore?status=UPCOMING"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#9292A5] hover:text-[#9B5CFF]"
            >
              See All <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingAnime.map((anime) => (
              <ComingSoonCard
                key={anime.id}
                anime={anime}
                initialReminded={remindedIds.has(anime.id)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
