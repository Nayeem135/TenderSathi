// Tests for the Saved tenders page: changing a status, editing a note,
// the status tabs and the empty state.
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "../api";
import { deferred, makeNotice, makeSaved } from "../test/fixtures";
import SavedPage from "./SavedPage";

vi.mock("../api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api")>()),
  listSavedTenders: vi.fn(),
  updateSavedTender: vi.fn(),
  deleteSavedTender: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

const listSaved = vi.mocked(api.listSavedTenders);
const update = vi.mocked(api.updateSavedTender);

const TITLE = "Improvement of Ullapara–Salanga road";

function renderPage(url = "/saved") {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/saved" element={<SavedPage />} />
      </Routes>
    </MemoryRouter>,
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.clearAllMocks();
  listSaved.mockResolvedValue([makeSaved()]);
});

describe("SavedPage status", () => {
  it("changes the status at once and saves it", async () => {
    const pending = deferred<api.SavedTender>();
    update.mockReturnValue(pending.promise);
    const user = renderPage();
    const select = await screen.findByLabelText(`Status of ${TITLE}`);

    await user.selectOptions(select, "preparing");

    expect(select).toHaveValue("preparing");
    expect(update).toHaveBeenCalledWith(10, { status: "preparing" });
    pending.resolve(makeSaved({ status: "preparing" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("puts the old status back if saving fails", async () => {
    update.mockRejectedValue(new api.ApiError(500, "Server unavailable"));
    const user = renderPage();
    const select = await screen.findByLabelText(`Status of ${TITLE}`);

    await user.selectOptions(select, "submitted");

    await waitFor(() => expect(select).toHaveValue("interested"));
    expect(toast.error).toHaveBeenCalledWith(
      "Couldn't change the status",
      expect.objectContaining({ description: "Server unavailable" }),
    );
  });
});

describe("SavedPage notes", () => {
  it("saves the note when the box loses focus", async () => {
    update.mockResolvedValue(makeSaved({ note: "Ask the bank for a credit line" }));
    const user = renderPage();
    const note = await screen.findByLabelText(`Note for ${TITLE}`);

    await user.type(note, "  Ask the bank for a credit line ");
    expect(update).not.toHaveBeenCalled();
    await user.tab();

    expect(update).toHaveBeenCalledWith(10, { note: "Ask the bank for a credit line" });
    expect(await screen.findByText("Saved", { selector: "p[aria-live]" })).toBeInTheDocument();
  });

  it("does not save when nothing changed, and Escape cancels", async () => {
    const user = renderPage();
    const note = await screen.findByLabelText(`Note for ${TITLE}`);

    await user.click(note);
    await user.tab();
    await user.type(note, "draft");
    await user.keyboard("{Escape}");

    expect(update).not.toHaveBeenCalled();
    expect(note).toHaveValue("");
  });

  it("brings the old note back if saving fails", async () => {
    listSaved.mockResolvedValue([makeSaved({ note: "Old note" })]);
    update.mockRejectedValue(new api.ApiError(422, "Note too long"));
    const user = renderPage();
    const note = await screen.findByLabelText(`Note for ${TITLE}`);

    await user.clear(note);
    await user.type(note, "New note");
    await user.tab();

    await waitFor(() => expect(note).toHaveValue("Old note"));
    expect(toast.error).toHaveBeenCalledWith("Couldn't save the note", expect.anything());
  });
});

describe("SavedPage tabs and empty states", () => {
  it("counts each status and filters by tab", async () => {
    listSaved.mockResolvedValue([
      makeSaved(),
      makeSaved({ id: 11, status: "submitted", notice: makeNotice({ id: 2, title: "Bridge works" }) }),
    ]);
    const user = renderPage();
    await screen.findByText(TITLE);

    expect(screen.getByRole("button", { name: "All 2" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Submitted 1" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Submitted 1" }));

    expect(screen.getByText("Bridge works")).toBeInTheDocument();
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });

  it("shows a friendly empty state with a way to find tenders", async () => {
    listSaved.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText("You haven't saved any tenders yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse tenders" })).toHaveAttribute("href", "/discover");
  });

  it("explains an empty tab", async () => {
    renderPage("/saved?status=archived");
    expect(await screen.findByText('Nothing in "Archived"')).toBeInTheDocument();
  });

  it("links to the report once a tender has been analysed", async () => {
    listSaved.mockResolvedValue([makeSaved({ tender_id: 7 })]);
    renderPage();
    expect(await screen.findByRole("link", { name: `Eligibility report for ${TITLE}` })).toHaveAttribute(
      "href",
      "/tenders/7/report",
    );
  });

  it("asks before removing", async () => {
    vi.mocked(api.deleteSavedTender).mockResolvedValue(undefined);
    const user = renderPage();
    await user.click(await screen.findByRole("button", { name: `Remove ${TITLE}` }));

    expect(screen.getByRole("alertdialog")).toHaveTextContent("Remove this saved tender?");
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(api.deleteSavedTender).toHaveBeenCalledWith(10);
    await waitFor(() => expect(screen.getByText("You haven't saved any tenders yet")).toBeInTheDocument());
  });
});
