'use client';

import Footer from "../Footer/Footer";
import styles from "./Layout.module.scss";


const LayoutPage = (props: { children: React.ReactNode }) => {
    return (
        <>
            <main className={styles.wrapper}>
                <section className={styles.container}>
                   {props.children}
                </section>
            </main>
            <Footer />
        </>
    )
}

export default LayoutPage;