import { redirect } from "next/navigation";

import LandingPage from "@/components/pages/LandingPage/LandingPage";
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
    <LandingPage />
  );
}
