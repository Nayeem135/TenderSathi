// The sign-in slideshow keeps going: after the last picture it starts again
// from the first, and hovering does not stop it.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AuthSlideshow from "./AuthSlideshow";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function current() {
  return screen.getAllByRole("button").find((dot) => dot.getAttribute("aria-current") === "true")!;
}

describe("AuthSlideshow", () => {
  it("has ten pictures, each with a line of motivation", () => {
    render(<AuthSlideshow />);
    expect(screen.getAllByRole("button")).toHaveLength(10);
    expect(screen.getByText("Build what connects people.")).toBeInTheDocument();
  });

  it("moves on by itself and wraps round to the first picture", () => {
    render(<AuthSlideshow />);
    expect(current()).toHaveAccessibleName(/^Picture 1 of 10/);

    for (let step = 2; step <= 10; step++) {
      act(() => vi.advanceTimersByTime(6000));
      expect(current()).toHaveAccessibleName(new RegExp(`^Picture ${step} of 10`));
    }
    act(() => vi.advanceTimersByTime(6000));
    expect(current()).toHaveAccessibleName(/^Picture 1 of 10/);
  });

  it("does not stop when the pointer is over it", () => {
    const { container } = render(<AuthSlideshow />);
    fireEvent.mouseEnter(container.firstChild as Element);
    act(() => vi.advanceTimersByTime(6000));
    expect(current()).toHaveAccessibleName(/^Picture 2 of 10/);
  });

  it("jumps to a picture from its dot and carries on from there", () => {
    render(<AuthSlideshow />);
    fireEvent.click(screen.getByRole("button", { name: /^Picture 10 of 10/ }));
    expect(screen.getByText("Find your gaps early, and close them in time.")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(6000));
    expect(current()).toHaveAccessibleName(/^Picture 1 of 10/);
  });
});
