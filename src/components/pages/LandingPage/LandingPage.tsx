'use client';

import { trackEvent } from "@/utils/mixpanel/mixpanel";
import CTA from "./CTA/CTA";
import Features from "./Features/Features";
import Games from "./Games/Games";
import Header from "./Header/Header";
import Hero from "./Hero/Hero";
import LayoutPage from "./Layout/Layout";
import { useEffect } from "react";
import { useDeviceType } from "@/hooks/useDeviceType";

const LandingPage = () => {
    const { isMobile, isTablet } = useDeviceType();
    useEffect(() => {
        trackEvent({
            eventName: "AccessEvent",
            page: "Landing",
            isGuest: true,
            device: isMobile ? "Mobile" : isTablet ? "Tablet" : "Desktop",
        });
    }, []);
    
    return (
        <LayoutPage>
            <Header />
            <Hero />
            <Games />
            <Features />
            <CTA />
        </LayoutPage >

    )
}

export default LandingPage;