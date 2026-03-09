import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Pausa Games - Crossword",
    description: "Play a crossword game. Take a pausa",
};


export default async function CrosswordLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {

    return (

        <>{ children }</>

    );
}
