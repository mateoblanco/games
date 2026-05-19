import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { apiRouter } from "./router";
import {
  buildGuestDailyPlayKey,
  createGuestDailyPlaysSetCookieHeader,
  createGuestId,
  createGuestIdSetCookieHeader,
  readGuestDailyPlaysFromRequest,
  readGuestIdFromRequest,
} from "@/server/auth/guest";
import {
  createRateLimitApiResponse,
  enforceApiRequestRateLimit,
  finalizeApiProtectionResponse,
  resolveEndpointSecurityDescriptor,
  type EndpointSecurityDescriptor,
} from "@/server/security/api-protection";
import { RateLimitExceededDomainError } from "@/server/domain/errors";

const openAPIHandler = new OpenAPIHandler(apiRouter);

type ORPCRequestContext = {
  userId?: string | null;
  ip?: string | null;
  endpoint?: EndpointSecurityDescriptor;
};

const GUEST_ROUTE_PATHS = new Set([
  "/api/starter_games",
  "/api/starter_trivia",
  "/api/starter_crossword",
  "/api/public_game_detail",
  "/api/public_game_attempt_status",
  "/api/public_trivia_start",
  "/api/public_crossword_start",
  "/api/daily_trivia",
  "/api/daily_trivia_start",
  "/api/daily_crossword",
  "/api/daily_crossword_start",
  "/api/daily_mini_crossword",
  "/api/daily_mini_crossword_start",
  "/api/themed_trivia",
  "/api/themed_trivia_start",
  "/api/themed_trivia_cancel",
  "/api/themed_crossword",
  "/api/themed_crossword_start",
  "/api/themed_crossword_cancel",
  "/api/trivia_submit_answer",
  "/api/trivia_apply_powerup",
  "/api/trivia_timeout_question",
  "/api/trivia_give_up",
  "/api/trivia_finalize",
  "/api/trivia_session_state",
  "/api/crossword_session_state",
  "/api/crossword_check_word",
  "/api/crossword_check_manual",
  "/api/crossword_powerup_letter",
  "/api/crossword_powerup_word",
  "/api/crossword_give_up",
  "/api/crossword_finalize",
]);

const DAILY_GAME_TYPE_BY_PATH: Record<string, "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD"> = {
  "/api/daily_trivia_start": "TRIVIA",
  "/api/daily_crossword_start": "CROSSWORD",
  "/api/daily_mini_crossword_start": "MINI_CROSSWORD",
};

const toUtcDateKey = (value: Date): string => {
  const normalized = new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  return normalized.toISOString().slice(0, 10);
};

const createApiErrorResponse = (status: number, code: string, message: string): Response =>
  new Response(
    JSON.stringify({
      code,
      message,
    }),
    {
      status,
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

export const handleORPCRequest = async (request: Request, context: ORPCRequestContext = {}) => {
  const requestUrl = new URL(request.url);
  const pathname = requestUrl.pathname;
  const endpoint = context.endpoint ?? resolveEndpointSecurityDescriptor(pathname);
  const shouldEnableGuestActor = GUEST_ROUTE_PATHS.has(pathname);
  const existingGuestId = context.userId ? null : readGuestIdFromRequest(request);
  const generatedGuestId =
    !context.userId && shouldEnableGuestActor && !existingGuestId ? createGuestId() : null;
  const actorId =
    context.userId ?? (shouldEnableGuestActor ? existingGuestId ?? generatedGuestId : null);
  let requestedDailyStartContext: { dateKey: string; locale: string } | null = null;

  try {
    await enforceApiRequestRateLimit({
      endpoint,
      pathname,
      userId: context.userId ?? null,
      actorId,
      ip: context.ip ?? null,
    });
  } catch (error) {
    if (error instanceof RateLimitExceededDomainError) {
      return finalizeApiProtectionResponse({
        request,
        response: createRateLimitApiResponse(endpoint),
        endpoint,
        userId: context.userId ?? null,
        actorId,
        ip: context.ip ?? null,
      });
    }

    throw error;
  }

  const dailyGameType = DAILY_GAME_TYPE_BY_PATH[pathname];
  if (!context.userId && dailyGameType) {
    try {
      const body = (await request.clone().json()) as { locale?: string; dailyDate?: string };
      const dateKey = body.dailyDate && /^\d{4}-\d{2}-\d{2}$/.test(body.dailyDate)
        ? body.dailyDate
        : toUtcDateKey(new Date());
      const locale = typeof body.locale === "string" && body.locale.trim().length > 0 ? body.locale : "en";
      requestedDailyStartContext = {
        dateKey,
        locale,
      };
      const guestDailyPlays = readGuestDailyPlaysFromRequest(request);
      const alreadyPlayed = guestDailyPlays.has(
        buildGuestDailyPlayKey({
          gameType: dailyGameType,
          locale,
          dateKey,
        })
      );

      if (alreadyPlayed) {
        return finalizeApiProtectionResponse({
          request,
          response: createApiErrorResponse(409, "DAILY_ALREADY_PLAYED", "Daily game already played"),
          endpoint,
          userId: context.userId ?? null,
          actorId,
          ip: context.ip ?? null,
        });
      }
    } catch {
      // Ignore malformed request bodies here; ORPC validation will handle them downstream.
    }
  }

  const result = await openAPIHandler.handle(request, {
    prefix: "/api",
    context: {
      userId: context.userId ?? null,
      actorId,
      ip: context.ip ?? null,
    },
  });

  if (result.matched) {
    const responseClone = result.response.clone();
    const nextResponse = new Response(result.response.body, {
      status: result.response.status,
      statusText: result.response.statusText,
      headers: new Headers(result.response.headers),
    });

    if (!context.userId && generatedGuestId) {
      nextResponse.headers.append("Set-Cookie", createGuestIdSetCookieHeader(generatedGuestId));
    }

    if (!context.userId && dailyGameType && nextResponse.ok) {
      try {
        const payload = (await responseClone.json()) as { dailyDate?: string; locale?: string };
        const dailyDate = payload.dailyDate ?? requestedDailyStartContext?.dateKey;
        const locale = payload.locale ?? requestedDailyStartContext?.locale;

        if (dailyDate && locale) {
          const guestDailyPlays = readGuestDailyPlaysFromRequest(request);
          guestDailyPlays.add(buildGuestDailyPlayKey({
            gameType: dailyGameType,
            locale,
            dateKey: dailyDate,
          }));
          nextResponse.headers.append("Set-Cookie", createGuestDailyPlaysSetCookieHeader(guestDailyPlays));
        }
      } catch {
        if (requestedDailyStartContext) {
          const guestDailyPlays = readGuestDailyPlaysFromRequest(request);
          guestDailyPlays.add(buildGuestDailyPlayKey({
            gameType: dailyGameType,
            locale: requestedDailyStartContext.locale,
            dateKey: requestedDailyStartContext.dateKey,
          }));
          nextResponse.headers.append("Set-Cookie", createGuestDailyPlaysSetCookieHeader(guestDailyPlays));
        }
      }
    }

    return finalizeApiProtectionResponse({
      request,
      response: nextResponse,
      endpoint,
      userId: context.userId ?? null,
      actorId,
      ip: context.ip ?? null,
    });
  }

  return finalizeApiProtectionResponse({
    request,
    response: new Response(
      JSON.stringify({
        error: "Not found",
      }),
      {
        status: 404,
        headers: { "Content-Type": "application/json" },
      }
    ),
    endpoint,
    userId: context.userId ?? null,
    actorId,
    ip: context.ip ?? null,
  });
};
