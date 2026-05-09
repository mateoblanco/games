import type { Metadata } from "next";

import { buildPageMetadata } from "@/lib/seo/metadata";
import AppHome from '@/components/pages/AppHome/AppHome';

type PlayPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: PlayPageProps): Promise<Metadata> {
  const { locale } = await params;

  return buildPageMetadata("play", locale);
}

export default function Page() {
  return <AppHome />;
}
