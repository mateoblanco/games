"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import Button from "@/components/base/Button/Button";
import styles from "./CTA.module.scss";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

const CTA = () => {
    const ref = useRef<HTMLDivElement>(null);
    const t = useTranslations("LandingPage.CTA");
    const shouldReduceMotion = useReducedMotion();
    const isInView = useInView(ref, {
        amount: 0.35,
        once: true,
    });
    const router = useRouter();

    const handleStartPlaying = () => {
        trackEvent({
            eventName: "ClickLandingCtaPlay",
        });
        router.push(`/play`);
    }

    return (
        <section className={styles.container}>
            <motion.div
                ref={ref}
                className={styles.cta_container}
                initial={false}
                animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: shouldReduceMotion ? 0 : 16 }}
                transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
            >
                {isInView ? (
                    <>
                        <h4 className={styles.cta_title}>{t("title")}</h4>
                        <Button variant="primary" label={t("start_playing_label")} type="button" onClick={handleStartPlaying} big />
                    </>
                ) : null}
            </motion.div>
        </section>
    )
}

export default CTA;