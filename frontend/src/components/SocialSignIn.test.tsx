// Google and Apple sign-in: a provider the server has not set up says so
// on click, and a first-time user is asked for a firm name before the
// account is made.
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "../api";
import { AuthProvider } from "../auth";
import SocialSignIn from "./SocialSignIn";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), success: vi.fn() }) }));

function renderIt() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <SocialSignIn />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("SocialSignIn", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it.each(["Google", "Apple"])("tells the user %s sign-in is not set up", async (provider) => {
    vi.spyOn(api, "getAuthProviders").mockResolvedValue({
      google_client_id: null,
      apple_client_id: null,
      apple_redirect_uri: null,
    });
    const user = userEvent.setup();
    renderIt();

    await user.click(screen.getByRole("button", { name: `Continue with ${provider}` }));

    expect(toast.info).toHaveBeenCalledWith(
      `${provider} sign-in is not set up yet`,
      expect.objectContaining({ description: expect.stringContaining("email and password") }),
    );
  });

  it("asks a new Apple user for their firm name, then signs them in", async () => {
    vi.spyOn(api, "getAuthProviders").mockResolvedValue({
      google_client_id: null,
      apple_client_id: "com.example.web",
      apple_redirect_uri: "http://localhost:5173",
    });
    window.AppleID = {
      auth: { init: vi.fn(), signIn: vi.fn().mockResolvedValue({ authorization: { id_token: "apple-token" } }) },
    };
    // The Apple script counts as loaded straight away.
    const append = vi.spyOn(document.head, "appendChild").mockImplementation((node) => {
      queueMicrotask(() => (node as HTMLScriptElement).onload?.(new Event("load")));
      return node;
    });
    const signIn = vi
      .spyOn(api, "socialSignIn")
      .mockRejectedValueOnce(new api.ApiError(422, "Enter your firm's name", { firm_name: "Firm name is required" }))
      .mockResolvedValueOnce({ access_token: "our-token" });
    const user = userEvent.setup();
    renderIt();

    await waitFor(() => expect(api.getAuthProviders).toHaveBeenCalled());
    await user.click(screen.getByRole("button", { name: "Continue with Apple" }));
    await user.type(await screen.findByLabelText("Firm name"), "Rahman Builders");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => expect(api.getToken()).toBe("our-token"));
    expect(signIn).toHaveBeenLastCalledWith("apple", "apple-token", "Rahman Builders");
    append.mockRestore();
  });
});
