"use client";
import { useEffect } from "react";
import { useStore } from "./store";

export default function HydrateStore() {
  useEffect(() => {
    useStore.getState().hydrateFromSupabase();
    return useStore.getState().watchAuth();
  }, []);
  return null;
}