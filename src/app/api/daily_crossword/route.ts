import { handleORPCRequest } from '@/lib/orpc/handler';

export async function POST(req: Request) {
  return handleORPCRequest(req);
}
