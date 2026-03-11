import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Pausa Games - Mini Crossword",
    description: "Play a mini crossword game. Take a pausa",
};


export default async function MiniCrosswordLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {

    return (

        <>{ children }</>

    );
}
