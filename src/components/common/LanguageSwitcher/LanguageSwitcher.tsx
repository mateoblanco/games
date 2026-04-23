import { useLocale } from "next-intl";
import { useTransition } from "react";
import Select from "@/components/base/Select/Select";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

const languageLabels: Record<string, string> = {
    en: "English",
    es: "Español",
};

const languageOptions = routing.locales.map((locale) => ({
    label: languageLabels[locale] ?? locale.toUpperCase(),
    value: locale,
}));

const LanguageSwitcher = () => {
    const locale = useLocale();
    const pathname = usePathname();
    const router = useRouter();
    const [, startTransition] = useTransition();

    const handleSetSelectedLanguage = (nextLocale: string) => {
        trackEvent({
            eventName: "ClickLanguage",
            language: nextLocale,
        })
        if (nextLocale === locale) {
            return;
        }

        startTransition(() => {
            router.replace(pathname, { locale: nextLocale });
        });
    };

    return (
            <Select
                options={languageOptions}
                value={locale}
                onValueChange={handleSetSelectedLanguage}
                config={{
                    align: 'end',
                }}
            />
    );
};

export default LanguageSwitcher;