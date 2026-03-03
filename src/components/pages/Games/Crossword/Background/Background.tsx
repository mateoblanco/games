import { useDeviceType } from '@/hooks/useDeviceType';
import styles from './Background.module.scss';

const COLUMNS_DESKTOP = "24";
const COLUMNS_TABLET = "10";
const COLUMNS_MOBILE = "6";

const useGridLayout = () => {
    const deviceType = useDeviceType()

    if (deviceType) {
        const columns = deviceType.isMobile
            ? Number(COLUMNS_MOBILE)
            : deviceType.isTablet
                ? Number(COLUMNS_TABLET)
                : Number(COLUMNS_DESKTOP)

        const itemSize = deviceType.width / columns
        const rows = deviceType.height / itemSize
        const items = Math.round(rows) * columns

        return {
            columns,
            itemSize,
            rows,
            items
        }
    } else {
        return null
    }


}


const Item = (props:{size:number,}) => {

    return (
        <span 
            className={styles.grid_item}
            style={{
                width: props.size,
                height: props.size,
            }}
        />
    )
}


const Background = () => {
    const gridLayout = useGridLayout()
    
    console.log(gridLayout)
    const renderGrid = () => {
        return new Array(gridLayout!.items)
            .fill("")
            .map((_e, i) => {
                console.log(i)
                return (
                    <Item key={`grid-item-${i}`} size={gridLayout!.itemSize} />
                )
            })

    }
    return (
        <div className={styles.grid}>
            {gridLayout && gridLayout.items && renderGrid()}
        </div>
    )
}

export default Background;