import Modal from "../../../base/Modal/Modal";
import Button from "../../../base/Button/Button";
import Switch from "@/components/base/Switch/Switch";
import CopyIcon from "@/assets/icons/copy.svg";
import CheckIcon from "@/assets/icons/check.svg";
import { useTranslations } from "next-intl";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useUser } from "@/providers/UserProvider";
import { GameType } from "@/store/atoms/common";
import classNames from "classnames";
import styles from "./ShareModal.module.scss";

type Props = {
    openModal: boolean;
    onOpenChange: (open: boolean) => void;
    gameType: GameType;
    publicLink: {
        url: string | null,
        onCopy: () => void,
        isPublic: boolean,
        onEnable?: () => Promise<void> | void,
        isEnabling?: boolean,
        isLoading?: boolean,
        isCopied?: boolean,
        hasError?: boolean,
    };
}

const ShareModal = (props: Props) => {
    const t = useTranslations('Games.Common.EndGameModal');
    const { isAuthenticated } = useUser();
    const publicLinkDisabled = !props.publicLink.isPublic
        || props.publicLink.isLoading
        || props.publicLink.isEnabling
        || !props.publicLink.url;

    return (
        <Modal open={props.openModal} onOpenChange={props.onOpenChange}>
            <div className={styles.modal_container}>
                <h3 className={styles.heading}>{t('public_link_title')}</h3>
                <p className={styles.subtitle}>{t('public_link_subtitle')}</p>

                <div className={styles.public_link_toggle}>
                    <Switch
                        label={t('public_link_switch_label')}
                        checked={props.publicLink.isPublic}
                        labelPosition="left"
                        onChange={(checked) => {
                            if (checked && !props.publicLink.isPublic) {
                                void props.publicLink.onEnable?.();
                            }
                        }}
                        disabled={Boolean(
                            props.publicLink.isLoading
                            || props.publicLink.isEnabling
                            || props.publicLink.isPublic
                            || !props.publicLink.url
                        )}
                    />
                    <p className={styles.public_link_helper}>
                        {props.publicLink.isPublic
                            ? t('public_link_helper_label')
                            : t('public_link_switch_helper_label')}
                    </p>
                    {props.publicLink.hasError && (
                        <p className={styles.public_link_error}>{t('public_link_error_label')}</p>
                    )}
                </div>

                <div className={classNames(styles.public_link_row, {
                    [styles.public_link_row_disabled]: publicLinkDisabled,
                })}>
                    <input
                        className={styles.public_link_value}
                        readOnly
                        disabled={publicLinkDisabled}
                        aria-label="Public link"
                        value={props.publicLink.url ?? (props.publicLink.isLoading ? t('public_link_loading_label') : "")}
                    />

                    <Button
                        type="button"
                        variant="ghost"
                        ariaLabel={props.publicLink.isCopied ? t('link_copied_label') : t('copy_link_label')}
                        icon={props.publicLink.isCopied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
                        onClick={() => {
                            props.publicLink.onCopy();
                            trackEvent({
                                eventName: "CopyGameLink",
                                gameType: props.gameType,
                                isGuest: !isAuthenticated,
                            });
                        }}
                        isLoading={Boolean(props.publicLink.isLoading || props.publicLink.isEnabling)}
                        disabled={publicLinkDisabled}
                    />
                </div>

                <div className={styles.actions}>
                    <Button
                        label={t('close_label')}
                        type="button"
                        variant="secondary"
                        onClick={() => props.onOpenChange(false)}
                    />
                </div>
            </div>
        </Modal>
    )
}

export default ShareModal;
