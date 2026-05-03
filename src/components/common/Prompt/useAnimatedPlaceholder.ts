import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

type Params = {
    topics: string[],
    showPlaceholder: boolean
}

const useAnimatedPlaceholder = (params: Params) => {
    const t = useTranslations('Prompt');
    const [placeholder, setPlaceholder] = useState("");


    

    useEffect(() => {
        const topics = params.showPlaceholder ? [
            t('placeholder'),
            ...params.topics,
        ] : params.topics;

        if (!topics.length) {
            return;
        }

        const typingSpeedMs = 60;
        const topicPauseMs = 3000;

        let cancelled = false;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        let topicIndex = 0;
        let charIndex = 0;

        const typeCurrentTopic = () => {
            if (cancelled) return;

            const currentTopic =topics[topicIndex] ?? "";

            if (charIndex <= currentTopic.length) {
                setPlaceholder(currentTopic.slice(0, charIndex));
                charIndex += 1;
                timeoutId = setTimeout(typeCurrentTopic, typingSpeedMs);
                return;
            }

            timeoutId = setTimeout(() => {
                if (cancelled) return;

                topicIndex = (topicIndex + 1) % topics.length;
                charIndex = 0;
                setPlaceholder("");
                typeCurrentTopic();
            }, topicPauseMs);
        };

        typeCurrentTopic();

        return () => {
            cancelled = true;
            if (timeoutId) clearTimeout(timeoutId);
        };
    }, [params.topics, t]);

    return params.topics.length ? placeholder : "";
}

export default useAnimatedPlaceholder;