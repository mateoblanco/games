import { Dialog } from '@base-ui/react/dialog';
import styles from './Modal.module.scss';
import { ScrollArea } from '@base-ui/react/scroll-area';
import classNames from 'classnames';

type Props = {
    children: React.ReactNode;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    scrollable?: boolean;
    disableCloseOutsideClicks?: boolean;
    withoutBorder?: boolean,
}

const Modal = (props: Props) => {
    const { open, onOpenChange } = props;

    const popupClassName = classNames(styles.Popup, {
        [styles.withoutBorder]: props.withoutBorder,
    });
    const popupScrollableClassName = classNames(styles.PopupScrollable, {
        [styles.withoutBorder]: props.withoutBorder,
    });


    const renderContent = () => {
        if (props.scrollable) {
            return (
                <Dialog.Popup className={popupScrollableClassName}>
                    <ScrollArea.Root className={styles.Body}>
                        <ScrollArea.Viewport className={styles.BodyViewport}>
                            <ScrollArea.Content className={styles.BodyContent}>
                                {props.children}
                            </ScrollArea.Content>
                        </ScrollArea.Viewport>
                        <ScrollArea.Scrollbar className={styles.Scrollbar}>
                            <ScrollArea.Thumb className={styles.ScrollbarThumb} />
                        </ScrollArea.Scrollbar>
                    </ScrollArea.Root>
                </Dialog.Popup>
            )
        }
        return (
            <Dialog.Popup className={popupClassName}>
                {props.children}
            </Dialog.Popup>
        )
    }
    return (
        <Dialog.Root
            open={open}
            onOpenChange={onOpenChange}
            disablePointerDismissal={props.disableCloseOutsideClicks}
        >
            <Dialog.Portal>
                <Dialog.Backdrop className={styles.Backdrop} />
                <Dialog.Viewport className={styles.Viewport}>

                    {renderContent()}
                </Dialog.Viewport>
            </Dialog.Portal>
        </Dialog.Root >
    );
};

export default Modal;