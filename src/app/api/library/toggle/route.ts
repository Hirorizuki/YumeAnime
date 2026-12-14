import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { WatchlistStatus } from "@prisma/client";
import { z } from "zod";

const toggleActionSchema = z.object({
  animeId: z.string().cuid(),
  type: z.enum(["WATCHLIST", "FAVORITE", "REMINDER"]),
  status: z.nativeEnum(WatchlistStatus).optional(),
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = toggleActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }

    const { animeId, type, status } = parsed.data;
    const userId = session.user.id;

    if (type === "FAVORITE") {
      const existing = await prisma.favorite.findUnique({
        where: { userId_animeId: { userId, animeId } },
      });

      if (existing) {
        await prisma.favorite.delete({ where: { id: existing.id } });
        return NextResponse.json({ active: false });
      } else {
        await prisma.favorite.create({ data: { userId, animeId } });
        return NextResponse.json({ active: true });
      }
    }

    if (type === "REMINDER") {
      const existing = await prisma.animeReminder.findUnique({
        where: { userId_animeId: { userId, animeId } },
      });

      if (existing) {
        await prisma.animeReminder.delete({ where: { id: existing.id } });
        return NextResponse.json({ active: false });
      } else {
        await prisma.animeReminder.create({ data: { userId, animeId } });
        return NextResponse.json({ active: true });
      }
    }

    // WATCHLIST
    const existingWatchlist = await prisma.watchlist.findUnique({
      where: { userId_animeId: { userId, animeId } },
    });

    if (existingWatchlist && !status) {
      await prisma.watchlist.delete({ where: { id: existingWatchlist.id } });
      return NextResponse.json({ active: false });
    }

    const entry = await prisma.watchlist.upsert({
      where: { userId_animeId: { userId, animeId } },
      update: { status: status ?? WatchlistStatus.PLAN_TO_WATCH },
      create: {
        userId,
        animeId,
        status: status ?? WatchlistStatus.PLAN_TO_WATCH,
      },
    });

    return NextResponse.json({ active: true, status: entry.status });
  } catch (error) {
    console.error("[LIBRARY_TOGGLE_ERROR]", error);
    return NextResponse.json({ error: "Gagal memperbarui library" }, { status: 500 });
  }
}
