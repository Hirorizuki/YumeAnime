import { AnimeSeason, AnimeStatus, AnimeType } from "@prisma/client";

const ANILIST_ENDPOINT = "https://graphql.anilist.co";

export interface AniListMedia {
  id: number;
  idMal: number | null;
  title: {
    romaji: string;
    english: string | null;
    native: string | null;
  };
  description: string | null;
  coverImage: {
    extraLarge: string;
    large: string;
  };
  bannerImage: string | null;
  format: string | null;
  status: string | null;
  season: string | null;
  seasonYear: number | null;
  episodes: number | null;
  duration: number | null;
  averageScore: number | null;
  popularity: number | null;
  genres: string[];
  studios: {
    edges: Array<{
      isMain: boolean;
      node: { name: string };
    }>;
  };
  trailer: {
    id: string;
    site: string;
  } | null;
  startDate: {
    year: number | null;
    month: number | null;
    day: number | null;
  } | null;
}

const MEDIA_FIELDS = `
  id
  idMal
  title {
    romaji
    english
    native
  }
  description(asHtml: false)
  coverImage {
    extraLarge
    large
  }
  bannerImage
  format
  status
  season
  seasonYear
  episodes
  duration
  averageScore
  popularity
  genres
  studios {
    edges {
      isMain
      node {
        name
      }
    }
  }
  trailer {
    id
    site
  }
  startDate {
    year
    month
    day
  }
`;

async function queryAniList<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const response = await fetch(ANILIST_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ query, variables }),
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(`AniList API Error: ${response.status} ${response.statusText}`);
  }

  const json = await response.json();
  if (json.errors) {
    throw new Error(json.errors[0]?.message || "GraphQL Error");
  }

  return json.data as T;
}

export async function searchAniListAnime(search: string, perPage = 12): Promise<AniListMedia[]> {
  const query = `
    query ($search: String, $perPage: Int) {
      Page(page: 1, perPage: $perPage) {
        media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
          ${MEDIA_FIELDS}
        }
      }
    }
  `;

  const data = await queryAniList<{ Page: { media: AniListMedia[] } }>(query, {
    search,
    perPage,
  });

  return data.Page.media;
}

export async function getAniListById(id: number): Promise<AniListMedia> {
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${MEDIA_FIELDS}
      }
    }
  `;

  const data = await queryAniList<{ Media: AniListMedia }>(query, { id });
  return data.Media;
}

export function mapAniListFormat(format: string | null): AnimeType {
  switch (format) {
    case "MOVIE":
      return AnimeType.MOVIE;
    case "OVA":
      return AnimeType.OVA;
    case "ONA":
      return AnimeType.ONA;
    case "SPECIAL":
      return AnimeType.SPECIAL;
    default:
      return AnimeType.TV;
  }
}

export function mapAniListStatus(status: string | null): AnimeStatus {
  switch (status) {
    case "RELEASING":
      return AnimeStatus.ONGOING;
    case "FINISHED":
      return AnimeStatus.COMPLETED;
    case "NOT_YET_RELEASED":
      return AnimeStatus.UPCOMING;
    case "HIATUS":
      return AnimeStatus.HIATUS;
    default:
      return AnimeStatus.ONGOING;
  }
}

export function mapAniListSeason(season: string | null): AnimeSeason | null {
  switch (season) {
    case "WINTER":
      return AnimeSeason.WINTER;
    case "SPRING":
      return AnimeSeason.SPRING;
    case "SUMMER":
      return AnimeSeason.SUMMER;
    case "FALL":
      return AnimeSeason.FALL;
    default:
      return null;
  }
}

export function cleanSynopsis(raw: string | null): string {
  if (!raw) return "";
  return raw.replace(/<[^>]*>?/gm, "").trim();
}
