import { describe, expect, it } from "vitest";

import {
  deadlineText,
  fitLevel,
  hasFilters,
  isUpcoming,
  lakhToTaka,
  readNoticeQuery,
  readOpenNotice,
  readSavedView,
  takaToLakh,
  writeNoticeQuery,
} from "./discovery";

const DAY = 24 * 60 * 60 * 1000;

describe("filters in the URL", () => {
  it("reads every filter back the way it was written", () => {
    const query = {
      q: "bridge",
      category: "works" as const,
      location: "Sirajganj",
      min_value: "10000000",
      max_value: "50000000",
      deadline_from: "2026-12-01",
      deadline_to: "2026-12-31",
      include_closed: true,
      sort: "fit" as const,
      page: 3,
    };
    expect(readNoticeQuery(writeNoticeQuery(query))).toEqual(query);
  });

  it("leaves defaults out so links stay short", () => {
    expect(writeNoticeQuery({ q: "", sort: "deadline", page: 1, include_closed: false }).toString()).toBe("");
  });

  it("ignores invalid values from a mistyped or old link", () => {
    const query = readNoticeQuery(
      new URLSearchParams("category=boats&sort=random&page=-2&min_value=abc&deadline_from=tomorrow"),
    );
    expect(query).toMatchObject({ category: "", sort: "deadline", page: 1, min_value: "", deadline_from: "" });
    expect(hasFilters(query)).toBe(false);
  });

  it("keeps the open notice separate from the filters", () => {
    const params = new URLSearchParams("q=road&notice=12");
    expect(readOpenNotice(params)).toBe(12);
    expect(writeNoticeQuery(readNoticeQuery(params)).has("notice")).toBe(false);
    expect(readOpenNotice(new URLSearchParams("notice=x"))).toBeNull();
  });

  it("converts lakh to taka and back", () => {
    expect(lakhToTaka("4.5")).toBe("450000");
    expect(lakhToTaka("")).toBe("");
    expect(lakhToTaka("-1")).toBe("");
    expect(takaToLakh("450000")).toBe("4.5");
  });

  it("reads the saved page's tab and sort", () => {
    expect(readSavedView(new URLSearchParams("status=preparing&sort=saved_at"))).toEqual({
      status: "preparing",
      sort: "saved_at",
    });
    expect(readSavedView(new URLSearchParams("status=won"))).toEqual({ status: "", sort: "deadline" });
  });
});

describe("fit wording", () => {
  it("puts every score into words", () => {
    expect(fitLevel(100).label).toBe("Good fit");
    expect(fitLevel(75).label).toBe("Good fit");
    expect(fitLevel(50).label).toBe("Fair fit");
    expect(fitLevel(25).label).toBe("Weak fit");
  });
});

describe("deadlines", () => {
  const now = new Date("2026-12-01T09:00:00Z");
  const at = (ms: number) => new Date(now.getTime() + ms).toISOString();

  it("counts whole days left and flags under three days", () => {
    expect(deadlineText(at(5 * DAY), now)).toEqual({ text: "5 days left", urgent: false, closed: false });
    expect(deadlineText(at(2 * DAY + 1000), now)).toEqual({ text: "2 days left", urgent: true, closed: false });
    expect(deadlineText(at(3 * 60 * 60 * 1000), now)).toEqual({ text: "Closes today", urgent: true, closed: false });
    expect(deadlineText(at(-1000), now)).toEqual({ text: "Closed", urgent: false, closed: true });
  });

  it("says tomorrow when under a day is left but the date has changed", () => {
    expect(deadlineText(at(20 * 60 * 60 * 1000), now)).toEqual({ text: "Closes tomorrow", urgent: true, closed: false });
  });

  it("calls a deadline upcoming within seven days, while still open", () => {
    expect(isUpcoming(at(6 * DAY), now)).toBe(true);
    expect(isUpcoming(at(8 * DAY), now)).toBe(false);
    expect(isUpcoming(at(-DAY), now)).toBe(false);
  });
});
