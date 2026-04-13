import Home from '@/components/pages/Home/Home';
import { buildPageMetadata } from '@/lib/seo/metadata';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return buildPageMetadata("home", locale);
}

export default function Page() {
  return <Home />;
}
