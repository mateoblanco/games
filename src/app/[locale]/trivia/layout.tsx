import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Pausa Games - Trivia",
    description: "Play a trivia game. Take a pausa",
};


export default async function TriviaLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {

    return (

        <>{ children }</>

    );
}
