import { describe, expect, it } from "vitest";
import {
  buildCsvString,
  formatRankMovement,
  formatSignalValue,
  priorityToBadgeTone,
  ssvcToBadgeTone,
} from "./formatters";

describe("formatters & null-vs-zero integrity", () => {
  it("distinguishes numeric zero, null, and not-applicable signals", () => {
    expect(formatSignalValue(0)).toBe("0");
    expect(formatSignalValue(0, { decimals: 2 })).toBe("0.00");
    expect(formatSignalValue(null)).toBe("Not Available");
    expect(formatSignalValue(undefined)).toBe("Not Available");
    expect(formatSignalValue(null, { applicable: false })).toBe("Not Applicable");
    expect(formatSignalValue(true)).toBe("Yes");
    expect(formatSignalValue(false)).toBe("No");
  });

  it("maps priority bands, SSVC labels, and rank movement cleanly", () => {
    expect(priorityToBadgeTone("Critical")).toBe("critical");
    expect(priorityToBadgeTone("High")).toBe("high");
    expect(priorityToBadgeTone("Medium")).toBe("medium");
    expect(priorityToBadgeTone("Low")).toBe("low");
    expect(priorityToBadgeTone(null)).toBe("neutral");

    expect(ssvcToBadgeTone("Act")).toBe("critical");
    expect(ssvcToBadgeTone("Attend")).toBe("high");
    expect(ssvcToBadgeTone("Track")).toBe("accent");

    expect(formatRankMovement(4)).toBe("+4 up");
    expect(formatRankMovement(-3)).toBe("3 down");
    expect(formatRankMovement(0)).toBe("No change");
  });

  it("builds valid CSV output with proper quote escaping", () => {
    const csv = buildCsvString(
      ["id", "title"],
      [
        ["FND-1", 'SQL Injection, "users" table'],
        ["FND-2", "Plain title"],
      ],
    );
    expect(csv).toBe('id,title\nFND-1,"SQL Injection, ""users"" table"\nFND-2,Plain title');
  });
});
