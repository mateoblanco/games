import { auth } from '@clerk/nextjs/server';
import { handleORPCRequest } from '@/server/orpc/handler';

const getRequestIp = (req: Request): string | null => {
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0]?.trim() ?? null;
  }

  return req.headers.get('x-real-ip');
};

export async function POST(req: Request) {
  const { userId } = await auth();
  return handleORPCRequest(req, { userId, ip: getRequestIp(req) });
}
