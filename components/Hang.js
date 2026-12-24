"use client";
import { useEffect, useRef } from "react";
import { hang } from "@/lib/sway";

/** Anything wrapped in this swings gently from its top edge. */
export default function Hang({ className = "", children }) {
  const ref = useRef(null);
  useEffect(() => hang(ref.current), []);
  return <div ref={ref} className={`hang ${className}`}>{children}</div>;
}
