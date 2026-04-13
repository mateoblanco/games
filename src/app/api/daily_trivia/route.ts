import { handleGameORPCRequest } from '@/server/api/orpc-route';

export async function POST(req: Request) {
  return handleGameORPCRequest(req);
}
