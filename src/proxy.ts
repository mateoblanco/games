import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

const isProtectedGameApiRoute = createRouteMatcher([
  "/api/daily_trivia(.*)",
  "/api/themed_trivia(.*)",
  "/api/trivia_submit_answer(.*)",
  "/api/trivia_apply_powerup(.*)",
  "/api/trivia_timeout_question(.*)",
  "/api/trivia_give_up(.*)",
  "/api/trivia_finalize(.*)",
  "/api/trivia_session_state(.*)",
  "/api/daily_crossword(.*)",
  "/api/daily_mini_crossword(.*)",
  "/api/themed_crossword(.*)",
  "/api/crossword_check_word(.*)",
  "/api/crossword_check_manual(.*)",
  "/api/crossword_powerup_letter(.*)",
  "/api/crossword_powerup_word(.*)",
  "/api/crossword_give_up(.*)",
  "/api/crossword_finalize(.*)",
]);

const isApiOrTrpcRoute = createRouteMatcher(["/(api|trpc)(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  if (isProtectedGameApiRoute(request)) {
    await auth.protect();
  }

  if (isApiOrTrpcRoute(request)) {
    return NextResponse.next();
  }

  return intlMiddleware(request);
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
