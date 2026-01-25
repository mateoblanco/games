import { Menu as BaseMenu } from '@base-ui/react/menu';
import styles from './Menu.module.scss';
import { forwardRef, useImperativeHandle, useState } from 'react';
import type { MouseEventHandler, ReactNode } from 'react';

type Props = {
    trigger: ReactNode;
    items: {
        label: string;
        onClick: () => void;
        disabled?: boolean;
    }[];
    onOpenChange?: (open: boolean) => void;
}

export type MenuHandle = {
    isOpen: boolean;
};

const Menu = forwardRef<MenuHandle, Props>((props, ref) => {
    const [isOpen, setIsOpen] = useState(false);

    useImperativeHandle(ref, () => ({ isOpen }), [isOpen]);

    const handleClick = (onClick: () => void): MouseEventHandler<HTMLElement> => (event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick();
    };
    const handleOpenChange = (open: boolean) => {
        setIsOpen(open);
        props.onOpenChange?.(open);
    };

    return (
        <BaseMenu.Root open={isOpen} onOpenChange={handleOpenChange}>
            <BaseMenu.Trigger className={styles.Button} >
                {props.trigger}
            </BaseMenu.Trigger>
            <BaseMenu.Portal>
                <BaseMenu.Positioner className={styles.Positioner} sideOffset={16} align="start" alignOffset={-16}>
                    <BaseMenu.Popup className={styles.Popup}>
                        {props.items.map((item) => (
                            <BaseMenu.Item className={styles.Item}  key={item.label} onClick={handleClick(item.onClick)} disabled={item.disabled}>{item.label}</BaseMenu.Item>
                        ))}
                    </BaseMenu.Popup>
                </BaseMenu.Positioner>
            </BaseMenu.Portal>
        </BaseMenu.Root>

    );
});

Menu.displayName = 'Menu';

export default Menu;