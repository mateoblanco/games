import { useLocale } from "next-intl";
import { usePathname as useNextPathname, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import Select from "@/components/base/Select/Select";
import { useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import WorldIcon from "@/assets/icons/world.svg";

const languageLabelsByLocale: Record<string, Record<string, string>> = {
    en: {
        en: "English",
        es: "Spanish",
    },
    es: {
        en: "Inglés",
        es: "Español",
    },
};

const localePrefixPattern = new RegExp(`^/(?:${routing.locales.join("|")})(?=/|$)`);

type Props = {
    showIcon?: boolean;
    hideArrow?: boolean;
    hideValue?: boolean;
}

const LanguageSwitcher = (props: Props) => {
    const locale = useLocale();
    const pathname = useNextPathname();
    const searchParams = useSearchParams();
    const router = useRouter();
    const [, startTransition] = useTransition();
    const languageLabels = languageLabelsByLocale[locale] ?? languageLabelsByLocale.en;
    const languageOptions = routing.locales.map((optionLocale) => ({
        label: languageLabels[optionLocale] ?? optionLocale.toUpperCase(),
        value: optionLocale,
    }));

    const handleSetSelectedLanguage = (nextLocale: string) => {
        trackEvent({
            eventName: "ClickLanguage",
            language: nextLocale,
        })
        if (nextLocale === locale) {
            return;
        }

        const normalizedPathname = pathname
            ? pathname.replace(localePrefixPattern, "") || "/"
            : "/";
        const search = searchParams.toString();
        const href = search ? `${normalizedPathname}?${search}` : normalizedPathname;

        startTransition(() => {
            router.replace(href, { locale: nextLocale });
        });
    };

    return (
            <Select
                options={languageOptions}
                value={locale}
                onValueChange={handleSetSelectedLanguage}
                config={{
                    align: 'end',
                    icon: props.showIcon ? WorldIcon : undefined,
                    hideArrow: props.hideArrow || false,
                    hideValue: props.hideValue || false,
                }}
            />
    );
};

export default LanguageSwitcher;
