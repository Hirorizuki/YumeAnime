import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Play } from "lucide-react";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";

interface LibraryPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/library");

  const { tab = "watchlist" } = await searchParams;
  const userId = session.user.id;

  const [watchlist, history, favorites] = await Promise.all([
    prisma.watchlist.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      include: { anime: true },
    }),
    prisma.watchHistory.findMany({
      where: { userId },
      orderBy: { watchedAt: "desc" },
      take: 30,
      include: { anime: true, episode: true },
    }),
    prisma.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { anime: true },
    }),
  ]);

  const tabs = [
    { id: "watchlist", label: "Watchlist", count: watchlist.length },
    { id: "history", label: "History", count: history.length },
    { id: "favorite", label: "Favorite", count: favorites.length },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <h1 className="font-display text-2xl font-extrabold text-white">My Library</h1>

      {/* Pill Tab Navigation (Persis Referensi My Library) */}
      <div className="mt-5 flex gap-2 rounded-2xl border border-[#232334] bg-[#12121B] p-1.5">
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <Link
              key={item.id}
              href={`/library?tab=${item.id}`}
              className={`flex-1 rounded-xl py-2.5 text-center text-xs font-bold transition sm:text-sm ${
                active
                  ? "bg-yume-gradient text-white shadow-md"
                  : "text-[#9292A5] hover:text-white"
              }`}
            >
              {item.label} ({item.count})
            </Link>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-6 space-y-3">
        {tab === "watchlist" &&
          (watchlist.length === 0 ? (
            <EmptyLibrary text="Watchlist kamu masih kosong." />
          ) : (
            watchlist.map((item) => (
              <LibraryRowCard
                key={item.id}
                href={`/anime/${item.anime.slug}`}
                poster={item.anime.posterUrl}
                title={item.anime.titleEnglish || item.anime.titleRomaji}
                subtitle={
                  item.anime.totalEpisodes
                    ? `Ep. ${item.anime.totalEpisodes} • ${item.status.replace("_", " ")}`
                    : item.status.replace("_", " ")
                }
              />
            ))
          ))}

        {tab === "history" &&
          (history.length === 0 ? (
            <EmptyLibrary text="Belum ada riwayat tontonan." />
          ) : (
            history.map((item) => (
              <LibraryRowCard
                key={item.id}
                href={`/watch/${item.anime.slug}/${item.episode.number}`}
                poster={item.anime.posterUrl}
                title={item.anime.titleEnglish || item.anime.titleRomaji}
                subtitle={`Episode ${item.episode.number} • ${new Date(
                  item.watchedAt
                ).toLocaleDateString("id-ID")}`}
              />
            ))
          ))}

        {tab === "favorite" &&
          (favorites.length === 0 ? (
            <EmptyLibrary text="Belum ada anime favorit." />
          ) : (
            favorites.map((item) => (
              <LibraryRowCard
                key={item.id}
                href={`/anime/${item.anime.slug}`}
                poster={item.anime.posterUrl}
                title={item.anime.titleEnglish || item.anime.titleRomaji}
                subtitle={`Score ${item.anime.averageScore.toFixed(1)} • ${item.anime.type}`}
              />
            ))
          ))}
      </div>
    </div>
  );
}

function LibraryRowCard({
  href,
  poster,
  title,
  subtitle,
}: {
  href: string;
  poster: string;
  title: string;
  subtitle: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-4 rounded-2xl border border-[#232334] bg-[#12121B] p-3 transition hover:border-[#9B5CFF]/60"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-xl bg-[#191926]">
          <Image src={poster} alt={title} fill className="object-cover" />
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold text-white">{title}</h3>
          <p className="mt-1 text-xs text-[#9292A5]">{subtitle}</p>
        </div>
      </div>

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#9B5CFF]/40 bg-[#9B5CFF]/15 text-[#9B5CFF]">
        <Play className="ml-0.5 h-4 w-4 fill-current" />
      </div>
    </Link>
  );
}

function EmptyLibrary({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-[#232334] bg-[#12121B]/50 py-14 text-center">
      <p className="text-sm text-[#9292A5]">{text}</p>
      <Link
        href="/explore"
        className="mt-4 inline-block rounded-xl bg-yume-gradient px-5 py-2.5 text-xs font-bold text-white"
      >
        Jelajahi Anime
      </Link>
    </div>
  );
}
