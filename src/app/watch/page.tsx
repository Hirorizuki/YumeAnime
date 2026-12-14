import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { auth } from "@/lib/auth/auth";
import { YumeVideoPlayer, VideoSourceItem } from "@/components/player/YumeVideoPlayer";

interface WatchPageProps {
  params: Promise<{ slug: string; episode: string }>;
}

export default async function WatchPage({ params }: WatchPageProps) {
  const { slug, episode: epParam } = await params;
  const epNumber = Number(epParam);
  if (Number.isNaN(epNumber)) notFound();

  const session = await auth();

  const anime = await prisma.anime.findUnique({
    where: { slug },
    include: {
      episodes: {
        orderBy: { number: "asc" },
        include: {
          videoSources: {
            where: { isWorking: true },
            orderBy: { isDefault: "desc" },
          },
        },
      },
    },
  });

  if (!anime) notFound();

  const currentIndex = anime.episodes.findIndex((e) => e.number === epNumber);
  if (currentIndex === -1) notFound();

  const currentEpisode = anime.episodes[currentIndex];
  const prevEpisode = currentIndex > 0 ? anime.episodes[currentIndex - 1] : null;
  const nextEpisode =
    currentIndex < anime.episodes.length - 1 ? anime.episodes[currentIndex + 1] : null;

  const savedProgress = session?.user?.id
    ? await prisma.watchProgress.findUnique({
        where: {
          userId_episodeId: {
            userId: session.user.id,
            episodeId: currentEpisode.id,
          },
        },
      })
    : null;

  const formattedSources: VideoSourceItem[] = currentEpisode.videoSources.map((src) => ({
    id: src.id,
    serverName: src.serverName,
    quality: src.quality,
    type: src.type,
    url: src.url,
    subtitles: Array.isArray(src.subtitles)
      ? (src.subtitles as Array<{ lang: string; label: string; url: string }>)
      : [],
  }));

  const displayTitle = anime.titleEnglish || anime.titleRomaji;

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="mb-4 flex items-center justify-between gap-4">
        <Link
          href={`/anime/${anime.slug}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#9292A5] transition hover:text-white sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4 text-[#9B5CFF]" />
          <span className="line-clamp-1">{displayTitle}</span>
        </Link>

        <span className="rounded-lg bg-[#12121B] px-3 py-1 text-xs font-bold text-[#9B5CFF]">
          Episode {currentEpisode.number}
        </span>
      </div>

      {/* Video Player */}
      <YumeVideoPlayer
        animeId={anime.id}
        animeSlug={anime.slug}
        episodeId={currentEpisode.id}
        sources={formattedSources}
        initialProgressSec={savedProgress?.progressSec ?? 0}
        nextEpisodeNumber={nextEpisode?.number ?? null}
        isLoggedIn={!!session?.user}
      />

      {/* Episode Navigation & List */}
      <div className="mx-auto mt-6 max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-lg font-bold text-white">
              Episode {currentEpisode.number}
              {currentEpisode.title ? `: ${currentEpisode.title}` : ""}
            </h1>
            <p className="text-xs text-[#9292A5]">{displayTitle}</p>
          </div>

          <div className="flex items-center gap-2">
            {prevEpisode && (
              <Link
                href={`/watch/${anime.slug}/${prevEpisode.number}`}
                className="inline-flex items-center gap-1 rounded-xl border border-[#232334] bg-[#12121B] px-3 py-2 text-xs font-semibold text-white hover:border-[#9B5CFF]"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Link>
            )}
            {nextEpisode && (
              <Link
                href={`/watch/${anime.slug}/${nextEpisode.number}`}
                className="inline-flex items-center gap-1 rounded-xl bg-yume-gradient px-3.5 py-2 text-xs font-semibold text-white"
              >
                Next <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>

        {/* Episode Selector Grid */}
        <div className="mt-6">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#9292A5]">
            All Episodes
          </h2>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
            {anime.episodes.map((ep) => {
              const active = ep.id === currentEpisode.id;
              return (
                <Link
                  key={ep.id}
                  href={`/watch/${anime.slug}/${ep.number}`}
                  className={`flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition ${
                    active
                      ? "border-[#9B5CFF] bg-[#9B5CFF] text-white shadow-[0_0_15px_rgba(155,92,255,0.5)]"
                      : "border-[#232334] bg-[#12121B] text-[#9292A5] hover:border-[#9B5CFF]/50 hover:text-white"
                  }`}
                >
                  {ep.number}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
