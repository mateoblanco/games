import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { apiRouter } from "./router";

const openAPIHandler = new OpenAPIHandler(apiRouter);

type ORPCRequestContext = {
  userId?: string | null;
};

export const handleORPCRequest = async (request: Request, context: ORPCRequestContext = {}) => {
  const result = await openAPIHandler.handle(request, {
    prefix: "/api",
    context: {
      userId: context.userId ?? null,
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
