import { auth } from "@clerk/nextjs/server";
import { createApiErrorResponse } from "@/server/api-errors";
import { RateLimitExceededDomainError } from "@/server/domain/errors";
import { getCurrentUserProfileSnapshot } from "@/server/user-profile";
import {
  buildApiRequestProtectionContext,
  createRateLimitApiResponse,
  enforceApiRequestRateLimit,
  finalizeApiProtectionResponse,
} from "@/server/security/api-protection";

export async function GET(request: Request) {
  const { userId } = await auth();
  const requestProtection = buildApiRequestProtectionContext(request, { userId });

  try {
    await enforceApiRequestRateLimit({
      endpoint: requestProtection.endpoint,
      pathname: new URL(request.url).pathname,
      userId: requestProtection.userId,
      actorId: userId ?? null,
      ip: requestProtection.ip,
    });
  } catch (error) {
    if (error instanceof RateLimitExceededDomainError) {
      return finalizeApiProtectionResponse({
        request,
        response: createRateLimitApiResponse(requestProtection.endpoint),
        endpoint: requestProtection.endpoint,
        userId: requestProtection.userId,
        actorId: userId ?? null,
        ip: requestProtection.ip,
      });
    }

    throw error;
  }

  const snapshot = await getCurrentUserProfileSnapshot();
  if (!snapshot) {
    return finalizeApiProtectionResponse({
      request,
      response: createApiErrorResponse("AUTH_REQUIRED", 401, "You must be logged in to perform this action"),
      endpoint: requestProtection.endpoint,
      userId: requestProtection.userId,
      actorId: userId ?? null,
      ip: requestProtection.ip,
    });
  }

  return finalizeApiProtectionResponse({
    request,
    response: Response.json(snapshot.profile),
    endpoint: requestProtection.endpoint,
    userId: requestProtection.userId,
    actorId: userId ?? null,
    ip: requestProtection.ip,
  });
}
