import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_GATE_COOKIE_NAME,
  getAccessGatePassword,
  isAccessGateEnabled,
} from "@/server/auth/accessGate";

export async function GET(request: NextRequest) {
  if (!isAccessGateEnabled()) {
    return NextResponse.json({ ok: true, unlocked: true });
  }

  const unlocked = request.cookies.get(ACCESS_GATE_COOKIE_NAME)?.value === "1";
  return NextResponse.json({ ok: true, unlocked });
}

export async function POST(request: NextRequest) {
  if (!isAccessGateEnabled()) {
    return NextResponse.json({ ok: true, unlocked: true });
  }

  const body = (await request.json().catch(() => null)) as { password?: string } | null;

  if (!body?.password || body.password !== getAccessGatePassword()) {
    return NextResponse.json({ ok: false, message: "Invalid password" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true, unlocked: true });

  response.cookies.set({
    name: ACCESS_GATE_COOKIE_NAME,
    value: "1",
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
