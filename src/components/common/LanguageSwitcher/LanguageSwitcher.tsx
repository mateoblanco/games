import { useLocale } from "next-intl";
import { usePathname as useNextPathname, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import Select from "@/components/base/Select/Select";
import { useRouter } from "@/i18n/navigation";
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

const localePrefixPattern = new RegExp(`^/(?:${routing.locales.join("|")})(?=/|$)`);

const LanguageSwitcher = () => {
    const locale = useLocale();
    const pathname = useNextPathname();
    const searchParams = useSearchParams();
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
                }}
            />
    );
};

export default LanguageSwitcher;
