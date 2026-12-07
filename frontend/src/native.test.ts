// The server address typed on the Android app's sign-in screen.
import { describe, expect, it } from "vitest";

import { apiBaseUrl, IS_NATIVE, normaliseServerUrl } from "./native";

describe("normaliseServerUrl", () => {
  it.each([
    ["192.168.0.105:8000", "http://192.168.0.105:8000"],
    ["  http://192.168.0.105:8000/ ", "http://192.168.0.105:8000"],
    ["https://api.tendersathi.example", "https://api.tendersathi.example"],
    ["https://example.org/tendersathi/", "https://example.org/tendersathi"],
    ["localhost:8000", "http://localhost:8000"],
    ["10.0.2.2", "http://10.0.2.2"],
    ["tendersathi-api.onrender.com", "https://tendersathi-api.onrender.com"],
    ["tendersathi-api.onrender.com/", "https://tendersathi-api.onrender.com"],
  ])("reads %j as %j", (text, url) => {
    expect(normaliseServerUrl(text)).toBe(url);
  });

  it.each(["", "   ", "http://"])("refuses %j", (text) => {
    expect(normaliseServerUrl(text)).toBeNull();
  });
});

describe("apiBaseUrl", () => {
  it("is the usual local backend in a browser", () => {
    expect(IS_NATIVE).toBe(false);
    expect(apiBaseUrl()).toBe(import.meta.env.VITE_API_URL ?? "http://localhost:8000");
  });
});
