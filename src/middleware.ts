import { auth } from "@/lib/auth/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const userRole = req.auth?.user?.role;

  const isAdminRoute = nextUrl.pathname.startsWith("/admin");
  const isProtectedUserRoute =
    nextUrl.pathname.startsWith("/library") ||
    nextUrl.pathname.startsWith("/settings");

  if (isAdminRoute) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login?callbackUrl=/admin", nextUrl));
    }
    if (userRole !== "ADMIN" && userRole !== "MODERATOR") {
      return NextResponse.redirect(new URL("/", nextUrl));
    }
  }

  if (isProtectedUserRoute && !isLoggedIn) {
    const callback = encodeURIComponent(nextUrl.pathname);
    return NextResponse.redirect(new URL(`/login?callbackUrl=${callback}`, nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  runtime: "nodejs",
  matcher: ["/admin/:path*", "/profile/:path*", "/library/:path*"],
};
