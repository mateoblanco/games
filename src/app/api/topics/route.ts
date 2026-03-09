import { handleORPCRequest } from '@/server/orpc/handler';

const getRequestIp = (req: Request): string | null => {
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0]?.trim() ?? null;
  }

  return req.headers.get('x-real-ip');
};

export async function GET(req: Request) {
  return handleORPCRequest(req, { ip: getRequestIp(req) });
}
