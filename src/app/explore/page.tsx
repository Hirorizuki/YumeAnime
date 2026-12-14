import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { AnimeCard } from "@/components/anime/AnimeCard";
import { GenreBadge } from "@/components/ui/GenreBadge";
import { AnimeStatus, AnimeType, Prisma } from "@prisma/client";

interface ExplorePageProps {
  searchParams: Promise<{
    q?: string;
    genre?: string;
    status?: string;
    type?: string;
    year?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = await searchParams;
  const q = params.q?.trim() || "";
  const genreSlug = params.genre || "";
  const status = params.status as AnimeStatus | undefined;
  const type = params.type as AnimeType | undefined;
  const year = params.year ? Number(params.year) : undefined;
  const sort = params.sort || "popularity";
  const page = Math.max(1, Number(params.page) || 1);
  const perPage = 18;

  const where: Prisma.AnimeWhereInput = {
    ...(q && {
      OR: [
        { titleRomaji: { contains: q, mode: "insensitive" } },
        { titleEnglish: { contains: q, mode: "insensitive" } },
        { titleJapanese: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(genreSlug && {
      genres: { some: { genre: { slug: genreSlug } } },
    }),
    ...(status && Object.values(AnimeStatus).includes(status) && { status }),
    ...(type && Object.values(AnimeType).includes(type) && { type }),
    ...(year && !Number.isNaN(year) && { releaseYear: year }),
  };

  let orderBy: Prisma.AnimeOrderByWithRelationInput = { popularity: "desc" };
  if (sort === "rating") orderBy = { averageScore: "desc" };
  if (sort === "latest") orderBy = { updatedAt: "desc" };
  if (sort === "title") orderBy = { titleRomaji: "asc" };

  const [genres, totalCount, animeList, popularTags] = await Promise.all([
    prisma.genre.findMany({ orderBy: { name: "asc" } }),
    prisma.anime.count({ where }),
    prisma.anime.findMany({
      where,
      orderBy,
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.anime.findMany({
      orderBy: { popularity: "desc" },
      take: 6,
      select: { id: true, titleEnglish: true, titleRomaji: true },
    }),
  ]);

  const totalPages = Math.ceil(totalCount / perPage);

  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const query = new URLSearchParams();
    const merged = {
      q: q || undefined,
      genre: genreSlug || undefined,
      status: status || undefined,
      type: type || undefined,
      sort: sort !== "popularity" ? sort : undefined,
      ...overrides,
    };
    Object.entries(merged).forEach(([k, v]) => {
      if (v) query.set(k, v);
    });
    const str = query.toString();
    return str ? `/explore?${str}` : "/explore";
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Search Bar (Sesuai Referensi UI) */}
      <form action="/explore" method="GET" className="relative flex items-center gap-2">
        {genreSlug && <input type="hidden" name="genre" value={genreSlug} />}
        {status && <input type="hidden" name="status" value={status} />}
        {type && <input type="hidden" name="type" value={type} />}

        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9292A5]" />
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search anime title..."
            className="h-12 w-full rounded-2xl border border-[#232334] bg-[#12121B] pl-11 pr-10 text-sm text-white placeholder-[#9292A5] focus:border-[#9B5CFF] focus:outline-none"
          />
          {q && (
            <Link
              href={buildUrl({ q: undefined, page: undefined })}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9292A5] hover:text-white"
            >
              <X className="h-4 w-4" />
            </Link>
          )}
        </div>

        <button
          type="submit"
          aria-label="Cari"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-yume-gradient text-white shadow-[0_6px_20px_-4px_rgba(155,92,255,0.6)] transition hover:opacity-95"
        >
          <Search className="h-5 w-5" />
        </button>
      </form>

      {/* Popular Search Chips (Sesuai Referensi) */}
      {!q && popularTags.length > 0 && (
        <div className="mt-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#9292A5]">
            Popular Search
          </h2>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {popularTags.map((item) => {
              const label = item.titleEnglish || item.titleRomaji;
              return (
                <Link
                  key={item.id}
                  href={`/explore?q=${encodeURIComponent(label)}`}
                  className="rounded-xl border border-[#232334] bg-[#12121B] px-3 py-1.5 text-xs font-medium text-[#D0D0DF] transition hover:border-[#9B5CFF]/50 hover:text-white"
                >
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Genres Horizontal / Wrap Pills */}
      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#9292A5]">
            Genres
          </h2>
          {genreSlug && (
            <Link
              href={buildUrl({ genre: undefined, page: undefined })}
              className="text-xs font-semibold text-[#9B5CFF] hover:underline"
            >
              Reset Genre
            </Link>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {genres.map((g) => (
            <Link
              key={g.id}
              href={buildUrl({
                genre: genreSlug === g.slug ? undefined : g.slug,
                page: undefined,
              })}
            >
              <GenreBadge name={g.name} active={genreSlug === g.slug} />
            </Link>
          ))}
        </div>
      </div>

      {/* Filter & Sort Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-[#232334]/70 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#9292A5]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#9B5CFF]" />
            Status:
          </span>
          {(["ONGOING", "COMPLETED", "UPCOMING"] as const).map((st) => (
            <Link
              key={st}
              href={buildUrl({ status: status === st ? undefined : st, page: undefined })}
              className={`rounded-lg px-2.5 py-1 font-medium capitalize transition ${
                status === st
                  ? "bg-[#9B5CFF] text-white"
                  : "bg-[#12121B] text-[#9292A5] hover:text-white"
              }`}
            >
              {st.toLowerCase()}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#9292A5]">Sort:</span>
          {[
            { id: "popularity", label: "Popular" },
            { id: "rating", label: "Top Rated" },
            { id: "latest", label: "Latest" },
          ].map((s) => (
            <Link
              key={s.id}
              href={buildUrl({ sort: s.id, page: undefined })}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                sort === s.id
                  ? "bg-[#9B5CFF]/20 text-[#9B5CFF]"
                  : "text-[#9292A5] hover:text-white"
              }`}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Result Grid */}
      <div className="mt-6">
        <p className="mb-4 text-xs text-[#9292A5]">
          Menampilkan <span className="font-semibold text-white">{animeList.length}</span> dari{" "}
          <span className="font-semibold text-white">{totalCount}</span> anime
        </p>

        {animeList.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-[#232334] bg-[#12121B]/50 py-16 text-center">
            <p className="font-display text-base font-bold text-white">Anime tidak ditemukan</p>
            <p className="mt-1 text-xs text-[#9292A5]">
              Coba kata kunci lain atau reset filter pencarian kamu.
            </p>
            <Link
              href="/explore"
              className="mt-4 rounded-xl bg-[#9B5CFF] px-4 py-2 text-xs font-bold text-white"
            >
              Reset Semua Filter
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-6">
            {animeList.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            {page > 1 && (
              <Link
                href={buildUrl({ page: String(page - 1) })}
                className="rounded-xl border border-[#232334] bg-[#12121B] px-4 py-2 text-xs font-semibold text-white hover:border-[#9B5CFF]"
              >
                Previous
              </Link>
            )}
            <span className="px-3 text-xs text-[#9292A5]">
              Page {page} of {totalPages}
            </span>
            {page < totalPages && (
              <Link
                href={buildUrl({ page: String(page + 1) })}
                className="rounded-xl border border-[#232334] bg-[#12121B] px-4 py-2 text-xs font-semibold text-white hover:border-[#9B5CFF]"
              >
                Next
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
