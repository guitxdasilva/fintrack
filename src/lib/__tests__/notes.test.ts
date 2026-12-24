import { describe, expect, it } from "vitest";
import { monthKey, normalizeStart, weekKey, weekLabel, weeksOfMonth } from "../notes";

describe("period keys", () => {
  it("keys a month by its day 1 (0-based month, overflowing years)", () => {
    expect(monthKey(2026, 11)).toBe("2026-12-01");
    expect(monthKey(2026, 12)).toBe("2027-01-01");
  });

  it("keys a week by its Monday", () => {
    expect(weekKey("2026-12-24")).toBe("2026-12-21"); // Thursday
    expect(weekKey("2026-12-21")).toBe("2026-12-21"); // Monday
    expect(weekKey("2026-12-27")).toBe("2026-12-21"); // Sunday
    expect(weekKey("2027-01-01")).toBe("2026-12-28"); // across the year
  });

  it("lists the weeks with a day in the month", () => {
    // Dec/2026 starts on a Tuesday and ends on a Thursday
    expect(weeksOfMonth(2026, 11)).toEqual([
      "2026-11-30",
      "2026-12-07",
      "2026-12-14",
      "2026-12-21",
      "2026-12-28",
    ]);
    // Feb/2027 starts on a Monday
    expect(weeksOfMonth(2027, 1)[0]).toBe("2027-02-01");
  });

  it("labels a week", () => {
    expect(weekLabel("2026-12-28")).toBe("28/12 a 03/01");
  });

  it("normalizes any day of a period, rejecting invalid dates", () => {
    expect(normalizeStart("MONTH", "2026-12-24")).toBe("2026-12-01");
    expect(normalizeStart("WEEK", "2026-12-24")).toBe("2026-12-21");
    expect(normalizeStart("WEEK", "2026-02-30")).toBeNull();
  });
});
