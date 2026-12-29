"use client";
import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 1000);
  return () => clearInterval(timer);
};

/** The current time to the second, or null while rendering on the server. */
export const useNow = () =>
  useSyncExternalStore<number | null>(subscribe, () => Math.floor(Date.now() / 1000) * 1000, () => null);
