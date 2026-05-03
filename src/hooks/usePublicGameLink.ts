'use client';

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useOrpc } from "@/providers/OrpcProvider";
import { GameMode, GameType } from "@/store/atoms/common";
import { getORPCErrorStatus } from "@/lib/api-errors";
import { routing } from "@/i18n/routing";

type Props = {
  gameType: GameType;
  gameMode: GameMode;
  isAuthenticated: boolean;
  sessionId: string | null;
  open: boolean;
};

export const usePublicGameLink = ({ gameType, gameMode, isAuthenticated, sessionId, open }: Props) => {
  const { client } = useOrpc();
  const queryClient = useQueryClient();
  const locale = useLocale();
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const resetCopiedUrlTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supportedGameType = gameType === GameType.CROSSWORD || gameType === GameType.TRIVIA
    ? gameType
    : null;
  const canShowPublicLink = Boolean(
    supportedGameType
    && gameMode === "themed"
    && isAuthenticated
    && sessionId
  );
  const publicGameLinkQueryKey = ["publicGameLinkForSession", supportedGameType, sessionId] as const;

  const {
    data,
    isLoading,
    isError,
  } = useQuery({
    queryKey: publicGameLinkQueryKey,
    queryFn: () => client.publicGameLinkForSession({
      gameType: supportedGameType!,
      sessionId: sessionId!,
    }),
    enabled: canShowPublicLink && open,
    retry: (failureCount, error) => {
      const status = getORPCErrorStatus(error);
      return status === 409 && failureCount < 3;
    },
    retryDelay: 400,
    staleTime: Infinity,
  });

  const {
    mutateAsync: enablePublicGameAsync,
    isPending: isEnablingPublicGame,
    isError: hasEnablePublicGameError,
  } = useMutation({
    mutationFn: async () => client.publishPublicGameForSession({
      gameType: supportedGameType!,
      sessionId: sessionId!,
    }),
    onSuccess: (nextData) => {
      queryClient.setQueryData(publicGameLinkQueryKey, nextData);
    },
  });

  const publicUrl = useMemo(() => {
    if (!data) {
      return null;
    }

    const localePrefixPattern = new RegExp(`^/(?:${routing.locales.join("|")})(?=/|$)`);
    const localizedPath = data.path.replace(localePrefixPattern, `/${locale}`);

    if (typeof window === "undefined") {
      return localizedPath;
    }

    return `${window.location.origin}${localizedPath}`;
  }, [data, locale]);

  useEffect(() => {
    return () => {
      if (resetCopiedUrlTimeoutRef.current) {
        clearTimeout(resetCopiedUrlTimeoutRef.current);
      }
    };
  }, []);

  const enablePublicGame = useCallback(async () => {
    if (!canShowPublicLink || !supportedGameType || !sessionId || data?.isPublic) {
      return;
    }

    await enablePublicGameAsync();
  }, [canShowPublicLink, data?.isPublic, enablePublicGameAsync, sessionId, supportedGameType]);

  const handleCopyPublicLink = useCallback(() => {
    if (!publicUrl) {
      return;
    }

    void navigator.clipboard.writeText(publicUrl).then(() => {
      if (resetCopiedUrlTimeoutRef.current) {
        clearTimeout(resetCopiedUrlTimeoutRef.current);
      }

      setCopiedUrl(publicUrl);
      resetCopiedUrlTimeoutRef.current = setTimeout(() => {
        setCopiedUrl(null);
        resetCopiedUrlTimeoutRef.current = null;
      }, 1000);
    }).catch((error) => {
      console.error(`Copy public ${supportedGameType?.toLowerCase()} link failed`, error);
    });
  }, [publicUrl, supportedGameType]);

  return {
    canShowPublicLink,
    publicUrl,
    isPublic: Boolean(data?.isPublic),
    enablePublicGame,
    handleCopyPublicLink,
    isLoadingPublicLink: isLoading,
    isEnablingPublicGame,
    isCopiedPublicLink: Boolean(publicUrl && copiedUrl === publicUrl),
    hasPublicLinkError: isError || hasEnablePublicGameError,
  };
};
