import { z } from "zod";
import { AnimeSeason, AnimeStatus, AnimeType, VideoSourceType, WatchlistStatus } from "@prisma/client";

export const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter").max(50),
  username: z
    .string()
    .min(3, "Username minimal 3 karakter")
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, "Username hanya boleh huruf, angka, dan underscore"),
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
});

export const watchProgressSchema = z.object({
  animeId: z.string().cuid(),
  episodeId: z.string().cuid(),
  progressSec: z.number().int().min(0),
  durationSec: z.number().int().min(0),
});

export const watchlistToggleSchema = z.object({
  animeId: z.string().cuid(),
  status: z.nativeEnum(WatchlistStatus).optional(),
});

export const commentSchema = z.object({
  animeId: z.string().cuid(),
  episodeId: z.string().cuid().optional().nullable(),
  parentId: z.string().cuid().optional().nullable(),
  content: z.string().min(1, "Komentar tidak boleh kosong").max(1500),
  isSpoiler: z.boolean().default(false),
});

export const ratingSchema = z.object({
  animeId: z.string().cuid(),
  score: z.number().int().min(1).max(10),
  review: z.string().max(2000).optional().nullable(),
});

export const adminCreateEpisodeSchema = z.object({
  animeId: z.string().cuid(),
  number: z.number().positive(),
  title: z.string().max(200).optional().nullable(),
  synopsis: z.string().optional().nullable(),
  thumbnailUrl: z.string().url().optional().nullable().or(z.literal("")),
  duration: z.number().int().positive().optional().nullable(),
  isFiller: z.boolean().default(false),
  sources: z
    .array(
      z.object({
        serverName: z.string().min(1),
        quality: z.string().default("1080p"),
        type: z.nativeEnum(VideoSourceType),
        url: z.string().url("URL sumber video tidak valid"),
        isDefault: z.boolean().default(false),
        subtitles: z
          .array(
            z.object({
              lang: z.string(),
              label: z.string(),
              url: z.string().url(),
            })
          )
          .optional(),
      })
    )
    .min(1, "Minimal 1 sumber video wajib diisi"),
});

export const adminAnimeUpdateSchema = z.object({
  titleRomaji: z.string().min(1),
  titleEnglish: z.string().optional().nullable(),
  titleJapanese: z.string().optional().nullable(),
  synopsis: z.string().optional().nullable(),
  posterUrl: z.string().url(),
  bannerUrl: z.string().url().optional().nullable().or(z.literal("")),
  type: z.nativeEnum(AnimeType),
  status: z.nativeEnum(AnimeStatus),
  season: z.nativeEnum(AnimeSeason).optional().nullable(),
  releaseYear: z.number().int().optional().nullable(),
  totalEpisodes: z.number().int().optional().nullable(),
  isTrending: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
});
