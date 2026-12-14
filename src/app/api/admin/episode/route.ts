import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { adminCreateEpisodeSchema } from "@/lib/validators/schemas";
import { NotificationType } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "MODERATOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = adminCreateEpisodeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { animeId, number, title, synopsis, thumbnailUrl, duration, isFiller, sources } =
      parsed.data;

    const anime = await prisma.anime.findUnique({
      where: { id: animeId },
      select: { id: true, slug: true, titleEnglish: true, titleRomaji: true, status: true },
    });

    if (!anime) {
      return NextResponse.json({ error: "Anime tidak ditemukan" }, { status: 404 });
    }

    const episode = await prisma.episode.create({
      data: {
        animeId,
        number,
        title: title || `Episode ${number}`,
        synopsis,
        thumbnailUrl: thumbnailUrl || null,
        duration,
        airedAt: new Date(),
        isFiller,
        videoSources: {
          create: sources.map((src, idx) => ({
            serverName: src.serverName,
            quality: src.quality,
            type: src.type,
            url: src.url,
            isDefault: src.isDefault || idx === 0,
            subtitles: src.subtitles ?? [],
          })),
        },
      },
    });

    // Jika sebelumnya UPCOMING, ubah otomatis menjadi ONGOING
    if (anime.status === "UPCOMING") {
      await prisma.anime.update({
        where: { id: animeId },
        data: { status: "ONGOING" },
      });
    }

    // Kirim notifikasi ke user yang memasang Set Reminder pada anime ini
    const reminders = await prisma.animeReminder.findMany({
      where: { animeId, isNotified: false },
    });

    if (reminders.length > 0) {
      const displayTitle = anime.titleEnglish || anime.titleRomaji;
      await prisma.notification.createMany({
        data: reminders.map((rem) => ({
          userId: rem.userId,
          type: NotificationType.NEW_EPISODE,
          title: `${displayTitle} Telah Rilis!`,
          message: `Episode ${number} sekarang sudah tersedia untuk ditonton di YUME ANIME.`,
          link: `/watch/${anime.slug}/${number}`,
        })),
      });

      await prisma.animeReminder.updateMany({
        where: { animeId, isNotified: false },
        data: { isNotified: true },
      });
    }

    await prisma.adminLog.create({
      data: {
        adminId: session.user.id,
        action: "CREATE_EPISODE",
        entityType: "EPISODE",
        entityId: episode.id,
        details: { animeId, episodeNumber: number },
      },
    });

    return NextResponse.json({ message: "Episode berhasil ditambahkan", episode }, { status: 201 });
  } catch (error) {
    console.error("[CREATE_EPISODE_ERROR]", error);
    return NextResponse.json({ error: "Gagal menambahkan episode" }, { status: 500 });
  }
}
