import { Toast as BaseToast } from "@base-ui/react";
import { ToastType } from "@/components/base/Toast/Toast";
import { useTranslations } from "next-intl";

type ErrorDescriptionKey = "message";

export const useAddErrorToast = () => {
    const t = useTranslations("Error");
    const toastManager = BaseToast.useToastManager();

    return (descriptionKey: ErrorDescriptionKey = "message") => {
        toastManager.add({
            title: t("title"),
            description: t(descriptionKey),
            type: ToastType.ERROR,
        });
    };
};
