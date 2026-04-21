import { NextRequest, NextResponse } from "next/server";
import {
  appendVaryValue,
  buildMarkdownDocument,
  estimateMarkdownTokens,
  getMarkdownBypassParam,
  getMarkdownRewritePath,
} from "@/lib/agents/markdown";
import { applySecurityHeaders } from "@/lib/security/http-headers";

export const dynamic = "force-dynamic";

const getTargetUrl = (request: NextRequest) => {
  const pathname = request.nextUrl.searchParams.get("pathname");
  const search = request.nextUrl.searchParams.get("search") ?? "";

  if (!pathname || !pathname.startsWith("/")) {
    return null;
  }

  if (
    pathname === getMarkdownRewritePath()
    || pathname.startsWith("/api")
    || pathname.startsWith("/trpc")
  ) {
    return null;
  }

  const targetUrl = request.nextUrl.clone();
  targetUrl.pathname = pathname;
  targetUrl.search = search;
  targetUrl.searchParams.set(getMarkdownBypassParam(), "0");

  return targetUrl;
};

export async function GET(request: NextRequest) {
  const targetUrl = getTargetUrl(request);

  if (!targetUrl) {
    return applySecurityHeaders(
      new NextResponse("Invalid markdown target.", {
        status: 400,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          Vary: "Accept",
        },
      })
    );
  }

  const upstreamResponse = await fetch(targetUrl, {
    headers: {
      Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
      "Accept-Language": request.headers.get("accept-language") ?? "",
      Cookie: request.headers.get("cookie") ?? "",
      "User-Agent": request.headers.get("user-agent") ?? "",
    },
    cache: "no-store",
    redirect: "follow",
  });

  const html = await upstreamResponse.text();
  const sourceUrl = targetUrl.toString().replace(/[?&]__agent_markdown=0\b/, "").replace(/\?$/, "");
  const markdown = buildMarkdownDocument({
    html,
    sourceUrl,
    status: upstreamResponse.status,
  });

  const responseHeaders = new Headers({
    "Content-Type": "text/markdown; charset=utf-8",
    "x-markdown-tokens": estimateMarkdownTokens(markdown).toString(),
    Vary: appendVaryValue(upstreamResponse.headers.get("vary"), "Accept"),
  });

  const contentLanguage = upstreamResponse.headers.get("content-language");

  if (contentLanguage) {
    responseHeaders.set("Content-Language", contentLanguage);
  }

  const response = new NextResponse(markdown, {
    status: upstreamResponse.status,
    headers: responseHeaders,
  });

  return applySecurityHeaders(response);
}
