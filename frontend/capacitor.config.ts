// Capacitor wraps the built web app (dist/) in a real Android app.
//
//   npm run android:build    # build the web app, copy it in, build the APK
//   npm run android:open     # open the project in Android Studio
//
// The app talks to the same FastAPI backend as the website. Its address is
// set on the sign-in screen ("Server address"), because a phone cannot reach
// the computer's "localhost". See src/native.ts.
import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.tendersathi.app",
  appName: "TenderSathi",
  webDir: "dist",
  server: {
    // Serve the app from http://localhost so it may call a backend on
    // http:// (a computer on the same Wi-Fi). With https it could only
    // call https servers.
    androidScheme: "http",
    cleartext: true,
  },
  android: {
    // Lets Chrome's DevTools (chrome://inspect) debug the app in debug builds.
    webContentsDebuggingEnabled: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      launchAutoHide: true,
      backgroundColor: "#1d4ed8",
      showSpinner: false,
      androidScaleType: "CENTER_INSIDE",
    },
    StatusBar: {
      backgroundColor: "#1d4ed8",
      style: "DARK",
      overlaysWebView: false,
    },
  },
};

export default config;
