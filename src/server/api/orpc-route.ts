import { auth } from "@clerk/nextjs/server";
import { handleORPCRequest } from "@/server/orpc/handler";
import { buildApiRequestProtectionContext } from "@/server/security/api-protection";

export const handleGameORPCRequest = async (request: Request) => {
  const { userId } = await auth();
  return handleORPCRequest(request, buildApiRequestProtectionContext(request, { userId }));
};
