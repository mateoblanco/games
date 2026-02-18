import { Menu as BaseMenu } from '@base-ui/react/menu';
import styles from './Menu.module.scss';
import { useState } from 'react';
import type { MouseEventHandler, ReactNode } from 'react';

type Props = {
    trigger: ReactNode;
    menuHeader?: ReactNode;
    items: {
        label: string;
        onClick: () => void;
        disabled?: boolean;
        withSeparator?: boolean;
        icon?: React.ReactNode;
    }[];
    onOpenChange?: (open: boolean) => void;
}


const Menu = (props: Props) => {
    const [isOpen, setIsOpen] = useState(false);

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
                <BaseMenu.Positioner className={styles.Positioner} sideOffset={8} align="start" alignOffset={0}>
                    <BaseMenu.Popup className={styles.Popup}>
                        {props.menuHeader && <>
                            <div className={styles.MenuHeader}>{props.menuHeader}</div>
                            <BaseMenu.Separator className={styles.Separator} />
                        </>
                        }
                        {props.items.map((item) => (
                            <div key={item.label}>
                                {item.withSeparator && <BaseMenu.Separator className={styles.Separator} />}
                                <BaseMenu.Item
                                    className={styles.Item}
                                    key={item.label}
                                    onClick={handleClick(item.onClick)}
                                    disabled={item.disabled}
                                >
                                    {item.icon}
                                    {item.label}
                                </BaseMenu.Item>
                            </div>
                        ))}

                    </BaseMenu.Popup>
                </BaseMenu.Positioner>
            </BaseMenu.Portal>
        </BaseMenu.Root>

    );
}



Menu.displayName = 'Menu';

export default Menu;