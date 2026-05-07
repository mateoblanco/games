'use client';

import { Fragment } from "react";
import { useTranslations } from "next-intl";
import Header from "../Header/Header";
import LayoutPage from "../Layout/Layout";
import styles from "./PrivacyPolicy.module.scss";

type LegalParagraph = {
    text: string;
} | {
    heading?: string;
    lines: string[];
};

type LegalSection = {
    title: string;
    paragraphs: LegalParagraph[];
};

const renderParagraph = (paragraph: LegalParagraph, index: number) => {
    if ("lines" in paragraph) {
        return (
            <p key={index}>
                {paragraph.heading ? (
                    <>
                        <strong>{paragraph.heading}</strong><br />
                    </>
                ) : null}
                {paragraph.lines.map((line, lineIndex) => (
                    <Fragment key={`${line}-${lineIndex}`}>
                        {line}
                        {lineIndex < paragraph.lines.length - 1 ? <br /> : null}
                    </Fragment>
                ))}
            </p>
        );
    }

    return <p key={index}>{paragraph.text}</p>;
};

const PrivacyPolicy = () => {
    const t = useTranslations("LandingPage.PrivacyPolicy");
    const sections = t.raw("sections") as LegalSection[];

    return (
        <LayoutPage>
            <Header />
            <section className={styles.wrapper}>
                <h1 className={styles.title}>{t("title")}</h1>
                {sections.map((section) => (
                    <div className={styles.section} key={section.title}>
                        <h2 className={styles.subtitle}>{section.title}</h2>
                        {section.paragraphs.map(renderParagraph)}
                    </div>
                ))}
            </section>
        </LayoutPage>
    )
}

export default PrivacyPolicy;
