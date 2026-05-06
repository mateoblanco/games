import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import LandingPage from "@/components/pages/LandingPage/LandingPage";

type MarketingHomePageProps = {
  params: Promise<{ locale: string }>;
};

export default async function MarketingHomePage({
  params,
}: MarketingHomePageProps) {
  const [{ locale }, { userId }] = await Promise.all([params, auth()]);

  if (userId) {
    redirect(`/${locale}/play`);
  }

  return (
    <LandingPage />
  );
}
