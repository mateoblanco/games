import type { ApiErrorCode, ApiErrorPayload } from "@/lib/api-error-contract";

export const createApiErrorPayload = (
  code: ApiErrorCode,
  message?: string
): ApiErrorPayload => ({
  code,
  ...(message ? { message } : {}),
});

export const createApiErrorResponse = (
  code: ApiErrorCode,
  status: number,
  message?: string
) => {
  return Response.json(createApiErrorPayload(code, message), { status });
};
