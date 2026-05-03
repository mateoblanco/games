import { handleGameORPCRequest } from '@/server/api/orpc-route';

export async function GET(req: Request) {
  return handleGameORPCRequest(req);
}
