import "server-only";

import { auth } from "@clerk/nextjs/server";

const isMissingClerkMiddlewareError = (error: unknown): boolean => {
  return (
    error instanceof Error &&
    error.message.includes("auth() was called but Clerk can't detect usage of clerkMiddleware()")
  );
};

export const getOptionalClerkUserId = async (): Promise<string | null> => {
  try {
    const { userId } = await auth();
    return userId;
  } catch (error) {
    if (isMissingClerkMiddlewareError(error)) {
      return null;
    }

    throw error;
  }
};
