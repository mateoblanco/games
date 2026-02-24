import { Toast as BaseToast } from "@base-ui/react";
import { ToastType } from "@/components/base/Toast/Toast";
import { useTranslations } from "next-intl";

export const useAddErrorToast = () => {
    const t = useTranslations("Error");
    const toastManager = BaseToast.useToastManager();

    return () => {
        toastManager.add({
            title: t("title"),
            description: t("message"),
            type: ToastType.ERROR,
        });
    };
};
