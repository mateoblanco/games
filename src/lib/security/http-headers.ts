import { EnvHelper } from "@/utils/EnvHelper";
import { appendVaryValue } from "@/lib/agents/markdown";

const buildContentSecurityPolicy = () => {
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https:",
    "style-src 'self' 'unsafe-inline' https:",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
    "worker-src 'self' blob:",
    "connect-src 'self' https: wss:",
    "frame-src 'self' https://*.clerk.accounts.dev https://*.clerk.dev https://*.clerk.com https://challenges.cloudflare.com",
  ];

  if (EnvHelper.runtime.isProduction) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
};

export const applySecurityHeaders = <T extends Response>(response: T): T => {
  response.headers.set("Vary", appendVaryValue(response.headers.get("Vary"), "Accept"));
  response.headers.set("Content-Security-Policy", buildContentSecurityPolicy());
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );

  if (EnvHelper.runtime.isProduction) {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }

  return response;
};
