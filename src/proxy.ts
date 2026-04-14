import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { applySecurityHeaders } from "@/lib/security/http-headers";

const intlMiddleware = createMiddleware(routing);
const sentryTunnelRoute = "/monitoring";
const localizedSentryTunnelRoute = new RegExp(
  `^/(?:${routing.locales.join("|")})${sentryTunnelRoute}$`
);

const isProtectedGameApiRoute = createRouteMatcher([
  "/api/themed_trivia(.*)",
  "/api/themed_crossword(.*)",
]);

const isApiOrTrpcRoute = createRouteMatcher(["/(api|trpc)(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  const { pathname, search } = request.nextUrl;

  if (pathname === sentryTunnelRoute) {
    return applySecurityHeaders(NextResponse.next());
  }

  if (localizedSentryTunnelRoute.test(pathname)) {
    const tunnelUrl = request.nextUrl.clone();
    tunnelUrl.pathname = sentryTunnelRoute;
    tunnelUrl.search = search;

    return applySecurityHeaders(NextResponse.rewrite(tunnelUrl));
  }

  if (isProtectedGameApiRoute(request)) {
    await auth.protect();
  }

  if (isApiOrTrpcRoute(request)) {
    return applySecurityHeaders(NextResponse.next());
  }

  return applySecurityHeaders(intlMiddleware(request));
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
