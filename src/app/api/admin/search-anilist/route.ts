import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { searchAniListAnime } from "@/lib/metadata/anilist";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "MODERATOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim();
    if (!query) {
      return NextResponse.json({ results: [] });
    }

    const results = await searchAniListAnime(query, 8);
    return NextResponse.json({ results });
  } catch (error) {
    console.error("[ADMIN_SEARCH_ANILIST_ERROR]", error);
    return NextResponse.json({ error: "Gagal mencari di AniList" }, { status: 500 });
  }
}
