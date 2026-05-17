import MiniCrosswordHome from '@/components/pages/Games/MiniCrossword/MiniCrosswordHome';
import StructuredDataScript from '@/components/seo/StructuredDataScript';
import { buildPageStructuredData } from '@/lib/seo/structuredData';

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Page({ params }: Props) {
  const { locale } = await params;

  return (
    <>
      <StructuredDataScript data={buildPageStructuredData('miniCrossword', locale)} />
      <MiniCrosswordHome />
    </>
  );
}
