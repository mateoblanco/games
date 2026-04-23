import { Menu as BaseMenu } from '@base-ui/react/menu';
import styles from './Menu.module.scss';
import { useState } from 'react';
import type { MouseEventHandler, ReactNode } from 'react';
import React from 'react';
import classNames from 'classnames';
import Spinner from '../Spinner/Spinner';


export type MenuItem = {
    type: "menu-item",
    label: string;
    onClick: () => void;
    disabled?: boolean;
    icon?: React.ReactNode;
    danger?: boolean;
    isLoading?: boolean;
} | ({
    type: "menu-render",
    label?: string,
    renderAction: React.ReactNode;
})

export type MenuItemSection = {
    items: MenuItem[];
    sectionTitle?: string,
};

type Props = {
    trigger: ReactNode;
    menuHeader?: ReactNode;
    itemsSections: MenuItemSection[];
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    trackEvent?: () => void;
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
        props.trackEvent?.();
        props.onOpenChange?.(open);
    };


    const renderItem = (item: MenuItem) => {
        switch (item.type) {
            case "menu-item":
                const itemClassName = classNames(styles.Item, {
                    [styles.danger]: item.danger,
                });
                return (
                    <div key={item.label}>
                        <BaseMenu.Item
                            className={itemClassName}
                            key={item.label}
                            onClick={handleClick(item.onClick)}
                            disabled={item.disabled}
                            closeOnClick={item.isLoading}
                            
                        >
                            {item.isLoading && <Spinner size="small"/>}
                            {!item.isLoading && item.icon}
                            {item.label}
                        </BaseMenu.Item>
                    </div>
                )
            case "menu-render":
                return <div className={styles.RenderItem}>
                    {item.label && <span>{item.label}</span>}
                    {item.renderAction}
                </div>;
            default:
                return null;
        }
    };

    return (
        <BaseMenu.Root open={isOpen} onOpenChange={handleOpenChange}>
            <BaseMenu.Trigger className={styles.Button} disabled={props.disabled}>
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
                        {props.itemsSections.map((itemSection, index) => {

                            const isItemLast = index === props.itemsSections.length - 1;

                            return (
                                <React.Fragment key={index}>
                                    {itemSection.sectionTitle && <div className={styles.ItemSectionTitle}>{itemSection.sectionTitle}</div>}
                                    <div className={styles.ItemSection}>
                                        {itemSection.items.map((item, itemIndex) => {
                                            return (
                                                <React.Fragment key={`${itemSection.sectionTitle}-${itemIndex}`}>
                                                    {renderItem(item)}
                                                </React.Fragment>
                                            )
                                        })}
                                    </div>
                                    {!isItemLast && <BaseMenu.Separator className={styles.Separator} />}
                                </React.Fragment>
                            )
                        })}

                    </BaseMenu.Popup>
                </BaseMenu.Positioner>
            </BaseMenu.Portal>
        </BaseMenu.Root>

    );
}



Menu.displayName = 'Menu';

export default Menu;
