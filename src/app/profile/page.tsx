import Link from "next/link";
import { redirect } from "next/navigation";
import { Bookmark, Heart, History, ShieldCheck, LogOut, Bell } from "lucide-react";
import { auth, signOut } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/profile");

  const userId = session.user.id;
  const [watchCount, favCount, watchlistCount] = await Promise.all([
    prisma.watchHistory.count({ where: { userId } }),
    prisma.favorite.count({ where: { userId } }),
    prisma.watchlist.count({ where: { userId } }),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      {/* Avatar & Identity Header */}
      <div className="flex flex-col items-center text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#9B5CFF] bg-yume-gradient text-3xl font-extrabold text-white shadow-[0_0_30px_rgba(155,92,255,0.5)]">
          {session.user.name?.[0]?.toUpperCase() || "Y"}
        </div>
        <h1 className="mt-4 font-display text-xl font-extrabold text-white">
          {session.user.name || "Yume Member"}
        </h1>
        <p className="text-xs text-[#9292A5]">{session.user.email}</p>

        {/* Stats Row (Watch | Favorite | Watchlist — Sesuai Referensi) */}
        <div className="mt-6 grid w-full grid-cols-3 divide-x divide-[#232334] rounded-2xl border border-[#232334] bg-[#12121B] py-4">
          <div>
            <p className="font-display text-lg font-extrabold text-white">{watchCount}</p>
            <p className="text-[11px] text-[#9292A5]">Watched</p>
          </div>
          <div>
            <p className="font-display text-lg font-extrabold text-white">{favCount}</p>
            <p className="text-[11px] text-[#9292A5]">Favorite</p>
          </div>
          <div>
            <p className="font-display text-lg font-extrabold text-white">{watchlistCount}</p>
            <p className="text-[11px] text-[#9292A5]">Watchlist</p>
          </div>
        </div>
      </div>

      {/* Menu List */}
      <div className="mt-6 space-y-2.5">
        {(session.user.role === "ADMIN" || session.user.role === "MODERATOR") && (
          <Link
            href="/admin"
            className="flex items-center justify-between rounded-2xl border border-[#9B5CFF]/50 bg-[#9B5CFF]/15 px-4 py-3.5 text-sm font-bold text-[#D8BFFF]"
          >
            <span className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-[#9B5CFF]" />
              Admin Dashboard
            </span>
            <span>→</span>
          </Link>
        )}

        <Link
          href="/library?tab=history"
          className="flex items-center gap-3 rounded-2xl border border-[#232334] bg-[#12121B] px-4 py-3.5 text-sm font-medium text-white hover:border-[#9B5CFF]/50"
        >
          <History className="h-5 w-5 text-[#9B5CFF]" />
          Watch History
        </Link>

        <Link
          href="/library?tab=watchlist"
          className="flex items-center gap-3 rounded-2xl border border-[#232334] bg-[#12121B] px-4 py-3.5 text-sm font-medium text-white hover:border-[#9B5CFF]/50"
        >
          <Bookmark className="h-5 w-5 text-[#9B5CFF]" />
          Watchlist
        </Link>

        <Link
          href="/library?tab=favorite"
          className="flex items-center gap-3 rounded-2xl border border-[#232334] bg-[#12121B] px-4 py-3.5 text-sm font-medium text-white hover:border-[#9B5CFF]/50"
        >
          <Heart className="h-5 w-5 text-[#9B5CFF]" />
          Favorite
        </Link>

        <Link
          href="/notifications"
          className="flex items-center gap-3 rounded-2xl border border-[#232334] bg-[#12121B] px-4 py-3.5 text-sm font-medium text-white hover:border-[#9B5CFF]/50"
        >
          <Bell className="h-5 w-5 text-[#9B5CFF]" />
          Notifications
        </Link>

        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button
            type="submit"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 py-3.5 text-sm font-bold text-rose-400 transition hover:bg-rose-500 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );
}
