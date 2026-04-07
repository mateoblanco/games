import { motion } from "motion/react";
import { ComponentProps, ReactNode } from "react";

type MotionDivProps = ComponentProps<typeof motion.div>;

type Props = {
    isBlockedCell: boolean;
    className: string;
    motionKey: string;
    motionInitial: MotionDivProps["initial"];
    motionAnimate: MotionDivProps["animate"];
    children: ReactNode;
};

const AnimatedCellShell = ({
    isBlockedCell,
    className,
    motionKey,
    motionInitial,
    motionAnimate,
    children,
}: Props) => {
    if (isBlockedCell) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            key={motionKey}
            className={className}
            style={{ transformOrigin: "center center" }}
            initial={motionInitial}
            animate={motionAnimate}
        >
            {children}
        </motion.div>
    );
};

export default AnimatedCellShell;
