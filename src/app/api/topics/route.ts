import { handleORPCRequest } from '@/lib/orpc/handler';

export async function GET(req: Request) {
  return handleORPCRequest(req);
}
