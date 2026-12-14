"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";

export default function RegisterPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: "", username: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      showToast("Akun berhasil dibuat! Silakan login.", "success");
      router.push("/login");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Registrasi gagal", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4">
      <div className="rounded-3xl border border-[#232334] bg-[#12121B] p-6 shadow-2xl sm:p-8">
        <div className="text-center">
          <h1 className="font-display text-2xl font-extrabold text-white">Create Account</h1>
          <p className="mt-1 text-xs text-[#9292A5]">Bergabung dengan komunitas YUME ANIME</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
          <input
            type="text"
            required
            placeholder="Nama Lengkap"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="h-11 w-full rounded-xl border border-[#232334] bg-[#09090F] px-3.5 text-sm text-white focus:border-[#9B5CFF] focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Username (huruf & angka)"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="h-11 w-full rounded-xl border border-[#232334] bg-[#09090F] px-3.5 text-sm text-white focus:border-[#9B5CFF] focus:outline-none"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="h-11 w-full rounded-xl border border-[#232334] bg-[#09090F] px-3.5 text-sm text-white focus:border-[#9B5CFF] focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Password (minimal 8 karakter)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="h-11 w-full rounded-xl border border-[#232334] bg-[#09090F] px-3.5 text-sm text-white focus:border-[#9B5CFF] focus:outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-yume-gradient py-3 text-sm font-bold text-white shadow-[0_8px_25px_-5px_rgba(155,92,255,0.6)] transition hover:opacity-95 disabled:opacity-50"
          >
            {loading ? "Mendaftarkan..." : "Daftar"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#9292A5]">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-bold text-[#9B5CFF] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
