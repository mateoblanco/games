import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { getCookieValue, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { apiRouter } from "./router";

const openAPIHandler = new OpenAPIHandler(apiRouter);

export const handleORPCRequest = async (request: Request) => {
  const sessionUserId = getCookieValue(request.headers.get("cookie"), SESSION_COOKIE_NAME);

  const result = await openAPIHandler.handle(request, {
    prefix: "/api",
    context: {
      sessionUserId,
    },
  });

  if (result.matched) {
    return result.response;
  }

  return new Response(
    JSON.stringify({
      error: "Not found",
    }),
    {
      status: 404,
      headers: { "Content-Type": "application/json" },
    }
  );
};
