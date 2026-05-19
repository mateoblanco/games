import { redirect } from "next/navigation";

import StructuredDataScript from "@/components/seo/StructuredDataScript";
import LandingPage from "@/components/pages/LandingPage/LandingPage";
import { buildPageStructuredData } from "@/lib/seo/structuredData";
import { getOptionalClerkUserId } from "@/server/auth/clerk";

type MarketingHomePageProps = {
  params: Promise<{ locale: string }>;
};

export default async function MarketingHomePage({
  params,
}: MarketingHomePageProps) {
  const [{ locale }, userId] = await Promise.all([params, getOptionalClerkUserId()]);

  if (userId) {
    redirect(`/${locale}/play`);
  }

  return (
    <>
      <StructuredDataScript data={buildPageStructuredData("home", locale)} />
      <LandingPage />
    </>
  );
}
