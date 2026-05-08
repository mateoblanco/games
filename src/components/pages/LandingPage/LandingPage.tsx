'use client';

import CTA from "./CTA/CTA";
import Features from "./Features/Features";
import Games from "./Games/Games";
import Header from "./Header/Header";
import Hero from "./Hero/Hero";
import LayoutPage from "./Layout/Layout";
import { useTrackAccessEvent } from "@/hooks/useTrackAccessEvent";

const LandingPage = () => {
    useTrackAccessEvent({
        page: "Landing",
        isGuest: true,
        waitForAuth: false,
    });
    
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
