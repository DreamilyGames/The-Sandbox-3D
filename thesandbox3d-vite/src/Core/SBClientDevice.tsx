import { useCallback, useEffect, useRef, useState } from "react";

export type SBScreenOrientation = "portrait" | "landscape";

export function GetScreenOrientation(): SBScreenOrientation 
{
  const [screenOrientation, setScreenOrientation] = useState<SBScreenOrientation>(() => {
    if (typeof window === "undefined") return "portrait";
    return window.matchMedia("(orientation: landscape)").matches ? "landscape" : "portrait";
  });

  // --- Screen orientation: matchMedia works identically on iOS and Android ---
  useEffect(() => {
    const mq = window.matchMedia("(orientation: landscape)");
    const onChange = (e: MediaQueryListEvent) =>
      setScreenOrientation(e.matches ? "landscape" : "portrait");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return screenOrientation;
}

export function IsDeviceMobilePhone() 
{
    return window.matchMedia("(max-width: 768px), (pointer: coarse) and (hover: none)").matches;
}