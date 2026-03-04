"use client";

import { createContext, useContext } from "react";
import { createAppORPC } from "@/lib/orpc/client";

type AppORPCState = ReturnType<typeof createAppORPC>;

const OrpcContext = createContext<AppORPCState | null>(null);

type Props = {
  value: AppORPCState;
  children: React.ReactNode;
};

export const OrpcProvider = ({ value, children }: Props) => {
  return <OrpcContext.Provider value={value}>{children}</OrpcContext.Provider>;
};

export const useOrpc = () => {
  const context = useContext(OrpcContext);

  if (!context) {
    throw new Error("useOrpc must be used inside <OrpcProvider>");
  }

  return context;
};
