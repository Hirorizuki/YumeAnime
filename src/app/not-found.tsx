import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 text-center">
      <span className="font-display text-6xl font-extrabold text-[#9B5CFF]">404</span>
      <h1 className="mt-3 font-display text-xl font-bold text-white">
        Dimensi Tidak Ditemukan
      </h1>
      <p className="mt-1 max-w-sm text-xs text-[#9292A5]">
        Halaman atau episode anime yang kamu cari tidak tersedia atau telah dipindahkan.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-2xl bg-yume-gradient px-6 py-3 text-xs font-bold text-white shadow-[0_8px_25px_-5px_rgba(155,92,255,0.6)]"
      >
        Kembali ke Beranda
      </Link>
    </div>
  );
}