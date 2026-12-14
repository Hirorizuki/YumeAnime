import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { watchProgressSchema } from "@/lib/validators/schemas";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = watchProgressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const { animeId, episodeId, progressSec, durationSec } = parsed.data;
    const isCompleted = durationSec > 0 && progressSec / durationSec >= 0.9;

    const progress = await prisma.watchProgress.upsert({
      where: {
        userId_episodeId: {
          userId: session.user.id,
          episodeId,
        },
      },
      update: {
        progressSec,
        durationSec,
        isCompleted,
      },
      create: {
        userId: session.user.id,
        animeId,
        episodeId,
        progressSec,
        durationSec,
        isCompleted,
      },
    });

    // Catat ke WatchHistory jika belum dicatat dalam 6 jam terakhir untuk episode ini
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    const recentHistory = await prisma.watchHistory.findFirst({
      where: {
        userId: session.user.id,
        episodeId,
        watchedAt: { gte: sixHoursAgo },
      },
    });

    if (!recentHistory) {
      await prisma.watchHistory.create({
        data: {
          userId: session.user.id,
          animeId,
          episodeId,
        },
      });
    }

    return NextResponse.json({ progress });
  } catch (error) {
    console.error("[WATCH_PROGRESS_ERROR]", error);
    return NextResponse.json({ error: "Failed to sync progress" }, { status: 500 });
  }
}
