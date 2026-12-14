import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://yumeanime.vercel.app";

  const animeList = await prisma.anime.findMany({
    select: { slug: true, updatedAt: true },
    take: 500,
  });

  const animeUrls: MetadataRoute.Sitemap = animeList.map((anime) => ({
    url: `${baseUrl}/anime/${anime.slug}`,
    lastModified: anime.updatedAt,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${baseUrl}/explore`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...animeUrls,
  ];
}