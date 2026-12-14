import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Outfit } from "next/font/google";
import "./globals.css";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { Navbar } from "@/components/layout/Navbar";
import { MobileNav } from "@/components/layout/MobileNav";
import { Footer } from "@/components/layout/Footer";
import { ToastProvider } from "@/components/ui/Toast";
import { AstralSplashScreen } from "@/components/ui/AstralSplashScreen";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "YUME ANIME — Beyond Reality Streaming",
    template: "%s | YUME ANIME",
  },
  description:
    "Platform streaming dan katalog anime modern dengan pengalaman sinematik, sinkronisasi progres otomatis, dan koleksi lengkap.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#09090F",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  let unreadNotifications = 0;
  if (session?.user?.id) {
    unreadNotifications = await prisma.notification.count({
      where: { userId: session.user.id, isRead: false },
    });
  }

  return (
    <html lang="id" className="dark">
      <body
        className={`${plusJakarta.variable} ${outfit.variable} min-h-screen bg-[#09090F] font-sans text-white antialiased selection:bg-[#9B5CFF] selection:text-white`}
      >
        <ToastProvider>
          <AstralSplashScreen />
          <Navbar user={session?.user} unreadNotifications={unreadNotifications} />
          <main className="min-h-[calc(100vh-4rem)]">{children}</main>
          <Footer />
          <MobileNav />
        </ToastProvider>
      </body>
    </html>
  );
}