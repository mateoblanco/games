import { createApiErrorResponse } from "@/server/api-errors";
import { getCurrentUserProfileSnapshot } from "@/server/user-profile";

export async function GET() {
  const snapshot = await getCurrentUserProfileSnapshot();
  if (!snapshot) {
    return createApiErrorResponse("AUTH_REQUIRED", 401, "You must be logged in to perform this action");
  }

  return Response.json(snapshot.profile);
}
