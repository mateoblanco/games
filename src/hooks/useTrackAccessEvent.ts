"use client";

import { useEffect, useRef } from "react";

import { useUser } from "@/providers/UserProvider";
import type { AccessEventPage } from "@/utils/mixpanel/events";
import { getDeviceType, trackEvent } from "@/utils/mixpanel/mixpanel";

type UseTrackAccessEventOptions = {
  page: AccessEventPage;
  isGuest?: boolean;
  waitForAuth?: boolean;
};

export const useTrackAccessEvent = ({
  page,
  isGuest,
  waitForAuth = true,
}: UseTrackAccessEventOptions) => {
  const { authLoaded, isAuthenticated } = useUser();
  const hasTrackedRef = useRef(false);

  useEffect(() => {
    if (hasTrackedRef.current) {
      return;
    }

    if (waitForAuth && !authLoaded) {
      return;
    }

    hasTrackedRef.current = true;
    void trackEvent({
      eventName: "AccessEvent",
      page,
      isGuest: isGuest ?? !isAuthenticated,
      device: getDeviceType(),
    });
  }, [authLoaded, isAuthenticated, isGuest, page, waitForAuth]);
};
