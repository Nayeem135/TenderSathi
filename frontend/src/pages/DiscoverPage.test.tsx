// Tests for the Discover page: filters drive the list and the URL, Save
// updates at once and rolls back on failure, and the empty state.
//
// api.ts is replaced with fakes (vi.mock), so each test decides what the
// "server" answers and when.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "../api";
import { deferred, makeNotice } from "../test/fixtures";
import DiscoverPage from "./DiscoverPage";

vi.mock("../api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api")>()),
  listNotices: vi.fn(),
  getNotice: vi.fn(),
  saveNotice: vi.fn(),
  deleteSavedTender: vi.fn(),
  analyzeSavedTender: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

const listNotices = vi.mocked(api.listNotices);
const saveNotice = vi.mocked(api.saveNotice);

function page(items = [makeNotice()]) {
  return { items, total: items.length, page: 1, page_size: 10 };
}

// Shows the current query string, so tests can check the URL.
function CurrentUrl() {
  return <output data-testid="url">{useLocation().search}</output>;
}

function renderPage(url = "/discover") {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/discover"
          element={
            <>
              <DiscoverPage />
              <CurrentUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.clearAllMocks();
  listNotices.mockResolvedValue(page());
});

describe("DiscoverPage filters", () => {
  it("loads the list for the filters in the URL", async () => {
    renderPage("/discover?category=goods&location=Rajshahi");
    expect(await screen.findByText("Improvement of Ullapara–Salanga road")).toBeInTheDocument();
    expect(listNotices).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: "goods", location: "Rajshahi", page: 1, page_size: 10 }),
    );
    expect(screen.getByLabelText("Category")).toHaveValue("goods");
  });

  it("updates the URL and reloads the list when a filter changes", async () => {
    const user = renderPage();
    await screen.findByText("Improvement of Ullapara–Salanga road");

    await user.selectOptions(screen.getByLabelText("Category"), "works");

    expect(screen.getByTestId("url")).toHaveTextContent("?category=works");
    await waitFor(() =>
      expect(listNotices).toHaveBeenLastCalledWith(expect.objectContaining({ category: "works" })),
    );
  });

  it("waits for typing to stop before searching", async () => {
    const user = renderPage();
    await screen.findByText("Improvement of Ullapara–Salanga road");
    const callsBefore = listNotices.mock.calls.length;

    await user.type(screen.getByLabelText("Search notices"), "bridge");

    // Not one request per letter: nothing yet, then a single search.
    expect(listNotices.mock.calls.length).toBe(callsBefore);
    await waitFor(() => expect(screen.getByTestId("url")).toHaveTextContent("?q=bridge"));
    await waitFor(() => expect(listNotices).toHaveBeenLastCalledWith(expect.objectContaining({ q: "bridge" })));
    expect(listNotices.mock.calls.length).toBe(callsBefore + 1);
  });

  it("goes back to page 1 when a filter changes", async () => {
    listNotices.mockResolvedValue({ ...page(), total: 30 });
    const user = renderPage("/discover?page=3");
    await screen.findByText("Improvement of Ullapara–Salanga road");

    await user.selectOptions(screen.getByLabelText("District"), "Pabna");

    expect(screen.getByTestId("url")).toHaveTextContent("?location=Pabna");
    expect(screen.getByTestId("url")).not.toHaveTextContent("page=");
  });
});

describe("DiscoverPage saving", () => {
  it("shows the notice as saved at once, before the server answers", async () => {
    const pending = deferred<api.SavedTender>();
    saveNotice.mockReturnValue(pending.promise);
    const user = renderPage();
    const button = await screen.findByRole("button", { name: /^Save Improvement/ });

    await user.click(button);

    // The server has not answered yet, but the button already says Saved.
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(within(button).getByText("Saved")).toBeInTheDocument();
    expect(saveNotice).toHaveBeenCalledWith(1);
  });

  it("puts the button back and shows an error if saving fails", async () => {
    const pending = deferred<api.SavedTender>();
    saveNotice.mockReturnValue(pending.promise);
    const user = renderPage();
    const button = await screen.findByRole("button", { name: /^Save Improvement/ });

    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");

    pending.reject(new api.ApiError(500, "Server unavailable"));

    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "false"));
    expect(toast.error).toHaveBeenCalledWith(
      "Couldn't save this notice",
      expect.objectContaining({ description: "Server unavailable" }),
    );
  });

  it("ignores a second click while the first is still on its way", async () => {
    saveNotice.mockReturnValue(deferred<api.SavedTender>().promise);
    const user = renderPage();
    const button = await screen.findByRole("button", { name: /^Save Improvement/ });

    await user.click(button);
    await user.click(button);

    expect(saveNotice).toHaveBeenCalledTimes(1);
  });

  it("removes a saved notice and rolls back if that fails", async () => {
    vi.mocked(api.deleteSavedTender).mockRejectedValue(new api.ApiError(500, "Nope"));
    listNotices.mockResolvedValue(page([makeNotice({ is_saved: true, saved_tender_id: 10 })]));
    const user = renderPage();
    const button = await screen.findByRole("button", { name: /^Remove Improvement/ });

    await user.click(button);

    expect(api.deleteSavedTender).toHaveBeenCalledWith(10);
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
    expect(toast.error).toHaveBeenCalled();
  });
});

describe("DiscoverPage states", () => {
  it("explains an empty result and offers to clear the filters", async () => {
    listNotices.mockResolvedValue(page([]));
    const user = renderPage("/discover?q=zzz");

    expect(await screen.findByText("No notices match these filters")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /Clear filters/ })[0]);
    expect(screen.getByTestId("url")).toHaveTextContent(/^$/);
  });

  it("shows an error with a way to try again", async () => {
    listNotices.mockRejectedValueOnce(new api.ApiError(0, "Cannot reach the server."));
    const user = renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("Cannot reach the server.");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Improvement of Ullapara–Salanga road")).toBeInTheDocument();
  });

  it("shows the fit in words on each card", async () => {
    renderPage();
    expect(await screen.findByText("Good fit")).toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument();
  });
});
