// Everything that is different when TenderSathi runs as the Android app
// (Capacitor, see capacitor.config.ts) instead of in a browser.
//
// - The backend address: in a browser it comes from VITE_API_URL. In the
//   app it is VITE_NATIVE_API_URL (the online server, see DEPLOY.md), and
//   the user can change it on the sign-in screen, for example to
//   http://192.168.0.105:8000 for a computer on the same Wi-Fi ("localhost"
//   on a phone is the phone itself). It is remembered on the phone.
// - The Android back button goes back a page, and closes the app on the
//   first page.
// - Links to other websites (such as "View on e-GP") open in the browser.
// - CSV reports are shared through Android's share sheet, since an app
//   cannot "download" a file the way a browser does.
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { StatusBar, Style } from "@capacitor/status-bar";

export const IS_NATIVE: boolean = Capacitor.isNativePlatform();

// ---- the backend address ---------------------------------------------------

const SERVER_KEY = "tendersathi_server";

// The Android emulator reaches the computer it runs on at 10.0.2.2.
const NATIVE_DEFAULT = "http://10.0.2.2:8000";

export function defaultServerUrl(): string {
  const fromEnv: string | undefined = import.meta.env.VITE_API_URL;
  if (IS_NATIVE) return import.meta.env.VITE_NATIVE_API_URL ?? NATIVE_DEFAULT;
  return fromEnv ?? "http://localhost:8000";
}

// The address every API request is sent to.
export function apiBaseUrl(): string {
  if (IS_NATIVE) {
    const saved = localStorage.getItem(SERVER_KEY);
    if (saved) return saved;
  }
  return defaultServerUrl();
}

// A computer on the same Wi-Fi (an IP address, localhost, or any address
// with a port) is reached over http; anything else, such as the online
// server tendersathi-api.onrender.com, over https.
function guessScheme(text: string): string {
  const host = text.split("/")[0];
  const local = /^(\d{1,3}(\.\d{1,3}){3}|localhost)(:\d+)?$/i.test(host) || /:\d+$/.test(host);
  return local ? "http" : "https";
}

// "192.168.0.105:8000" -> "http://192.168.0.105:8000",
// "tendersathi-api.onrender.com" -> "https://tendersathi-api.onrender.com".
// Returns null when the text is not a usable address.
export function normaliseServerUrl(text: string): string | null {
  let value = text.trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) value = `${guessScheme(value)}://${value}`;
  if (/^https?:\/\/\/*$/i.test(value)) return null; // a scheme and nothing else
  try {
    const url = new URL(value);
    if (!url.hostname) return null;
    return `${url.protocol}//${url.host}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}

export function setServerUrl(url: string): void {
  localStorage.setItem(SERVER_KEY, url);
}

// Asks the backend's /health; true when it answers. Waits up to 90 seconds:
// the free online server sleeps when nobody uses it and takes about a
// minute to wake up.
export async function checkServer(url: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90_000);
    const response = await fetch(`${url}/health`, { signal: controller.signal });
    clearTimeout(timer);
    return response.ok;
  } catch {
    return false;
  }
}

// ---- files -------------------------------------------------------------------

// Saves the CSV in the app's cache and opens the share sheet, so the user
// can send it by email, WhatsApp or save it to Drive.
export async function shareCsv(fileName: string, csv: string): Promise<void> {
  const written = await Filesystem.writeFile({
    path: fileName,
    data: "﻿" + csv,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  await Share.share({ title: fileName, files: [written.uri], dialogTitle: "Share the report" });
}

// ---- start-up ------------------------------------------------------------------

export function setupNativeApp(): void {
  if (!IS_NATIVE) return;
  document.documentElement.classList.add("native-app");

  // Back button: go back a page, or leave the app from the first page.
  void App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack && window.history.length > 1) window.history.back();
    else void App.exitApp();
  });

  // Links to other sites open in the browser, not inside the app.
  document.addEventListener(
    "click",
    (event) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return;
      const url = new URL(link.href, window.location.href);
      if (/^https?:$/.test(url.protocol) && url.host !== window.location.host) {
        event.preventDefault();
        void Browser.open({ url: url.href });
      }
    },
    true,
  );

  // A status bar in the app's blue, with light icons.
  void StatusBar.setBackgroundColor({ color: "#1d4ed8" }).catch(() => {});
  void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
}
