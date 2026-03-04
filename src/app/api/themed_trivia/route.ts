import { auth } from '@clerk/nextjs/server';
import { handleORPCRequest } from '@/lib/orpc/handler';

export async function POST(req: Request) {
  const { userId } = await auth();
  return handleORPCRequest(req, { userId });
}
