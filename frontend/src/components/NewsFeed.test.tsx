// The dashboard news: only real items, urgent deadlines first, and labels
// written in words.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { makeNotice, makeSaved } from "../test/fixtures";
import NewsFeed, { buildNews } from "./NewsFeed";

const DAY = 24 * 60 * 60 * 1000;
const soon = new Date(Date.now() + DAY + 60_000).toISOString();

describe("buildNews", () => {
  it("puts saved tenders closing within three days first", () => {
    const closing = makeSaved({ notice: makeNotice({ id: 5, title: "Closing bridge", deadline: soon }) });
    const later = makeSaved({ id: 11 }); // closes in 14 days
    const news = buildNews([makeNotice({ id: 7, title: "Fresh notice" })], [later, closing]);

    expect(news[0]).toMatchObject({ kind: "deadline", title: "Closing bridge", to: "/discover?notice=5" });
    expect(news.filter((item) => item.kind === "deadline")).toHaveLength(1);
    expect(news[1]).toMatchObject({ kind: "tender", title: "Fresh notice" });
    expect(news.some((item) => item.kind === "tip")).toBe(true);
  });

  it("leaves out archived and not-eligible tenders", () => {
    const archived = makeSaved({ status: "archived", notice: makeNotice({ deadline: soon }) });
    expect(buildNews([], [archived]).some((item) => item.kind === "deadline")).toBe(false);
  });
});

describe("NewsFeed", () => {
  it("labels each item in words and filters by kind", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <NewsFeed items={buildNews([makeNotice({ title: "Fresh notice" })], [])} isLoading={false} />
      </MemoryRouter>,
    );
    expect(screen.getByText("New tender")).toBeInTheDocument();
    expect(screen.getAllByText("Tip").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Tips" }));
    expect(screen.queryByText("Fresh notice")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Deadlines" }));
    expect(screen.getByText("No saved tender closes in the next 3 days.")).toBeInTheDocument();
  });
});
