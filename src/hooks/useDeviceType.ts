"use client";

import { useEffect, useState } from "react";

type DeviceState = {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
};

const getDeviceFlags = (width: number) => ({
  isMobile: width < 768,
  isTablet: width >= 768 && width < 1024,
  isDesktop: width >= 1024,
});

export const useDeviceType = (): DeviceState => {
  const [state, setState] = useState<DeviceState>({
    width: 0,
    height: 0,
    isMobile: false,
    isTablet: false,
    isDesktop: false,
  });

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const update = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const flags = getDeviceFlags(width);

      setState({
        width,
        height,
        ...flags,
      });
    };

    update();
    window.addEventListener("resize", update);

    return () => {
      window.removeEventListener("resize", update);
    };
  }, []);

  return state;
};
