'use client';

import { useEffect } from "react";
import { useParams } from "next/navigation";
import * as Sentry from "@sentry/nextjs";

import AppErrorView from "@/components/common/AppErrorView/AppErrorView";
import { appBodyClassName } from "@/app/app-shell";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  const params = useParams<{ locale?: string }>();
  const locale = params?.locale === "es" ? "es" : "en";

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang={locale}>
      <body className={appBodyClassName}>
        <AppErrorView locale={locale} onRetry={reset} fullScreen />
      </body>
    </html>
  );
}
