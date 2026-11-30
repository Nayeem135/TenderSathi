// The fit badge must say what it means in words, not only through colour.
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import FitBadge from "./FitBadge";

describe("FitBadge", () => {
  it.each([
    [85, "Good fit"],
    [50, "Fair fit"],
    [25, "Weak fit"],
  ])("shows %i%% as words and a number", (score, words) => {
    render(<FitBadge score={score} />);
    const badge = screen.getByText(words);
    expect(badge).toHaveTextContent(`${words}${score}%`);
  });

  it("keeps the icon out of what screen readers read", () => {
    const { container } = render(<FitBadge score={85} />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
