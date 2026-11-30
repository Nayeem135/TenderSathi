// The Google and Apple buttons are not connected yet; a click must say so
// rather than do nothing.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { describe, expect, it, vi } from "vitest";

import SocialSignIn from "./SocialSignIn";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn() }) }));

describe("SocialSignIn", () => {
  it.each(["Google", "Apple"])("tells the user %s sign-in is not ready yet", async (provider) => {
    const user = userEvent.setup();
    render(<SocialSignIn />);

    await user.click(screen.getByRole("button", { name: `Continue with ${provider}` }));

    expect(toast.info).toHaveBeenCalledWith(
      `${provider} sign-in is coming soon`,
      expect.objectContaining({ description: expect.stringContaining("email and password") }),
    );
  });
});
