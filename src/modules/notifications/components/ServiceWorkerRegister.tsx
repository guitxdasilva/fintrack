"use client";

import { useEffect } from "react";

/** Registers /sw.js so the app is installable and can receive push. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
