// Builds the Android app (APK) from the web app.
//
//   npm run android:build            # debug APK, installable on any phone
//
// Steps: build the web app (dist/), copy it into the Android project
// (npx cap sync), then run Gradle. The APK is copied to
// frontend/android-build/TenderSathi-debug.apk.
//
// Needs the Android SDK and a JDK 21. They are found automatically when
// installed in the usual places (Android Studio installs both), or set
// ANDROID_HOME and JAVA_HOME yourself.
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { homedir, platform } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const android = join(root, "android");
const isWindows = platform() === "win32";
const localAppData = process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local");

function findSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    join(localAppData, "Android", "Sdk"),
    join(homedir(), "Library", "Android", "sdk"),
    join(homedir(), "Android", "Sdk"),
  ];
  return candidates.find((dir) => dir && existsSync(join(dir, "platforms")));
}

function javaMajor(javaHome) {
  try {
    const out = execSync(`"${join(javaHome, "bin", isWindows ? "java.exe" : "java")}" -version 2>&1`).toString();
    return Number(/version "(\d+)/.exec(out)?.[1] ?? 0);
  } catch {
    return 0;
  }
}

function findJdk() {
  const candidates = [process.env.JAVA_HOME];
  for (const base of [join(localAppData, "Programs"), "C:/Program Files/Eclipse Adoptium", "C:/Program Files/Java"]) {
    if (existsSync(base)) {
      for (const name of readdirSync(base).sort().reverse()) {
        if (/^jdk-?21/i.test(name)) candidates.push(join(base, name));
      }
    }
  }
  candidates.push(
    "C:/Program Files/Android/Android Studio/jbr",
    "/Applications/Android Studio.app/Contents/jbr/Contents/Home",
  );
  // Gradle and the Android plugin are tested with JDK 21.
  return candidates.find((dir) => dir && existsSync(dir) && javaMajor(dir) === 21)
    ?? candidates.find((dir) => dir && existsSync(dir) && javaMajor(dir) >= 17);
}

function run(command, options = {}) {
  console.log(`\n> ${command}`);
  execSync(command, { stdio: "inherit", ...options });
}

const variant = process.argv.includes("--release") ? "release" : "debug";
const sdk = findSdk();
const jdk = findJdk();
if (!sdk) {
  console.error("Android SDK not found. Install Android Studio, or set ANDROID_HOME.");
  process.exit(1);
}
if (!jdk) {
  console.error("JDK 21 not found. Install it (https://adoptium.net) or set JAVA_HOME.");
  process.exit(1);
}
console.log(`Android SDK: ${sdk}\nJDK: ${jdk}`);

// Gradle reads the SDK location from local.properties (not committed).
writeFileSync(join(android, "local.properties"), `sdk.dir=${sdk.replaceAll("\\", "/")}\n`);

run("npm run build", { cwd: root });
run("npx cap sync android", { cwd: root });

const task = variant === "release" ? "assembleRelease" : "assembleDebug";
const env = { ...process.env, JAVA_HOME: jdk, ANDROID_HOME: sdk };
run(`${isWindows ? "gradlew.bat" : "./gradlew"} ${task} --no-daemon`, { cwd: android, env });

const apkDir = join(android, "app", "build", "outputs", "apk", variant);
const apk = readdirSync(apkDir).find((name) => name.endsWith(".apk"));
const outDir = join(root, "android-build");
mkdirSync(outDir, { recursive: true });
const target = join(outDir, `TenderSathi-${variant}.apk`);
copyFileSync(join(apkDir, apk), target);
console.log(`\nAPK ready: ${target}`);
