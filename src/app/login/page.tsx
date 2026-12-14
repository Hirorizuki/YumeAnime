"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useToast } from "@/components/ui/Toast";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setLoading(false);

    if (res?.error) {
      showToast("Email atau password salah", "error");
    } else {
      showToast("Selamat datang kembali di YUME ANIME!", "success");
      router.push(callbackUrl);
      router.refresh();
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4">
      <div className="rounded-3xl border border-[#232334] bg-[#12121B] p-6 shadow-2xl sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-yume-gradient text-xl font-extrabold text-white">
            夢
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-white">Sign In</h1>
          <p className="mt-1 text-xs text-[#9292A5]">
            Masuk untuk sinkronisasi watchlist & progres tontonan
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#9292A5]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#232334] bg-[#09090F] px-3.5 text-sm text-white focus:border-[#9B5CFF] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#9292A5]">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#232334] bg-[#09090F] px-3.5 text-sm text-white focus:border-[#9B5CFF] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-yume-gradient py-3 text-sm font-bold text-white shadow-[0_8px_25px_-5px_rgba(155,92,255,0.6)] transition hover:opacity-95 disabled:opacity-50"
          >
            {loading ? "Memproses..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#9292A5]">
          Belum punya akun?{" "}
          <Link href="/register" className="font-bold text-[#9B5CFF] hover:underline">
            Daftar Sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}
