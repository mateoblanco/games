import Button from "@/components/base/Button/Button";

type Locale = 'en' | 'es';

type AppErrorViewProps = {
  locale?: Locale;
  onRetry: () => void;
  fullScreen?: boolean;
};

const CONTENT: Record<Locale, { title: string; description: string; retry: string }> = {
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
};

export default function AppErrorView({
  locale = 'en',
  onRetry,
  fullScreen = false,
}: AppErrorViewProps) {
  const copy = CONTENT[locale];

  return (
    <main
      style={{
        minHeight: fullScreen ? '100vh' : '60vh',
        display: 'grid',
        placeItems: 'center',
        padding: '2rem 1rem',
        textAlign: 'center',
      }}
    >
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '24px',
        textAlign: 'center',
      }}>
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          textAlign: 'center',
        }}>

          <h1>{copy.title}</h1>
          <p>{copy.description}</p>
        </div>

        <Button variant="primary" label={copy.retry} type="button" onClick={onRetry} />
      </div>
    </main>
  );
}
