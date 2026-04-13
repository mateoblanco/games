'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import * as Sentry from '@sentry/nextjs';

import AppErrorView from '@/components/common/AppErrorView/AppErrorView';

type RouteErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function Error({ error, reset }: RouteErrorProps) {
  const params = useParams<{ locale?: string }>();
  const locale = params?.locale === 'es' ? 'es' : 'en';

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return <AppErrorView locale={locale} onRetry={reset} />;
}
