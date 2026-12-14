import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { commentSchema } from "@/lib/validators/schemas";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rate = checkRateLimit(`comment:${session.user.id}`, 10, 60_000);
    if (!rate.success) {
      return NextResponse.json(
        { error: "Terlalu cepat mengirim komentar. Tunggu sebentar." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const created = await prisma.comment.create({
      data: {
        userId: session.user.id,
        animeId: parsed.data.animeId,
        episodeId: parsed.data.episodeId ?? null,
        parentId: parsed.data.parentId ?? null,
        content: parsed.data.content,
        isSpoiler: parsed.data.isSpoiler,
      },
      include: {
        user: { select: { name: true, username: true } },
      },
    });

    return NextResponse.json(
      {
        comment: {
          id: created.id,
          content: created.content,
          createdAt: created.createdAt.toISOString(),
          user: created.user,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[COMMENT_POST_ERROR]", error);
    return NextResponse.json({ error: "Gagal mengirim komentar" }, { status: 500 });
  }
}
