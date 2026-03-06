'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

const CONTENT = {
  en: {
    title: 'Something went wrong.',
    description: 'Please try again.',
    retry: 'Try again',
  },
  es: {
    title: 'Algo salio mal.',
    description: 'Intenta de nuevo.',
    retry: 'Reintentar',
  },
} as const;

export default function Error({ error, reset }: ErrorProps) {
  const params = useParams<{ locale?: string }>();
  const locale = params?.locale === 'es' ? 'es' : 'en';
  const copy = CONTENT[locale];

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      style={{
        minHeight: '60vh',
        display: 'grid',
        placeItems: 'center',
        padding: '2rem 1rem',
        textAlign: 'center',
      }}
    >
      <div>
        <h1>{copy.title}</h1>
        <p>{copy.description}</p>
        <button type="button" onClick={reset}>
          {copy.retry}
        </button>
      </div>
    </main>
  );
}
