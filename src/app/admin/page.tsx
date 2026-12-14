import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "MODERATOR")) {
    redirect("/");
  }

  const [totalAnime, totalEpisodes, totalUsers, totalComments, localAnimeList] =
    await Promise.all([
      prisma.anime.count(),
      prisma.episode.count(),
      prisma.user.count(),
      prisma.comment.count(),
      prisma.anime.findMany({
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          titleRomaji: true,
          titleEnglish: true,
          status: true,
          _count: { select: { episodes: true } },
        },
      }),
    ]);

  return (
    <AdminDashboardClient
      stats={{ totalAnime, totalEpisodes, totalUsers, totalComments }}
      localAnimeList={localAnimeList}
    />
  );
}
