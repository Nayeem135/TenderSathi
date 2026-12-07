// The installable app (PWA): registers the service worker (public/sw.js)
// and keeps the browser's "install" offer so a button can show it.
//
// The service worker is registered only in the built app (npm run build),
// not under the dev server, where it would cache files that keep changing.
// Browsers allow it on https:// pages and on localhost.
import { useEffect, useState } from "react";

import { IS_NATIVE } from "./native";

// Chrome / Edge / Android fire this when the app can be installed.
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredPrompt: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export function registerServiceWorker(): void {
  // The Android app already has its files on the phone; it needs no worker.
  if (!import.meta.env.PROD || IS_NATIVE || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Without it the app still works; it just cannot be used offline.
    });
  });
}

export function listenForInstallPrompt(): void {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // keep it for our own button
    deferredPrompt = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
}

// Running as the installed app (from the home screen), not in a browser tab.
export function isStandalone(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

// iPhone and iPad Safari have no install prompt; the user adds the app
// from the Share menu instead.
export function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

// [canInstall, install]: canInstall is true while the browser offers it.
export function useInstallPrompt(): [boolean, () => Promise<boolean>] {
  const [canInstall, setCanInstall] = useState(deferredPrompt !== null);
  useEffect(() => {
    const update = () => setCanInstall(deferredPrompt !== null);
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);

  async function install(): Promise<boolean> {
    if (!deferredPrompt) return false;
    const prompt = deferredPrompt;
    deferredPrompt = null;
    notify();
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    return outcome === "accepted";
  }

  return [canInstall, install];
}
