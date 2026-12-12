import { describe, expect, it } from "vitest";
import { axisTimeLabel, dateTimeLabel, formatPercent, formatPrice, formatWhole, signed } from "./format.ts";

describe("numbers", () => {
  it("formats prices with one decimal", () => {
    expect(formatPrice(96631.91)).toBe("96,631.9");
    expect(formatPrice(1)).toBe("1.0");
    expect(formatPrice(1.26)).toBe("1.3");
  });

  it("formats whole numbers", () => {
    expect(formatWhole(25000.4)).toBe("25,000");
    expect(formatWhole(1.5)).toBe("2");
  });

  it("signs with a real minus", () => {
    expect(signed(1500)).toBe("+1,500");
    expect(signed(0)).toBe("+0");
    expect(signed(-1350)).toBe("−1,350");
    expect(signed(-175, formatWhole, "$")).toBe("−$175");
    expect(signed(2, (v) => `<${v}>`)).toBe("+<2>");
  });

  it("formats percentages", () => {
    expect(formatPercent(1.923)).toBe("+1.92%");
    expect(formatPercent(-0.5)).toBe("−0.50%");
  });
});

describe("times", () => {
  const midnight = Date.UTC(2026, 11, 4);
  it("labels the time axis", () => {
    expect(axisTimeLabel(midnight)).toBe("4 Dec");
    expect(axisTimeLabel(midnight + 9 * 3600e3)).toBe("09:00");
    expect(axisTimeLabel(Date.UTC(2026, 0, 31, 13))).toBe("13:00");
  });

  it("labels a date and hour", () => {
    expect(dateTimeLabel(Date.UTC(2026, 0, 9, 13))).toBe("9 Jan 13:00");
    expect(dateTimeLabel(Date.UTC(2026, 6, 9, 7), " · ")).toBe("9 Jul · 07:00");
    const all = Array.from({ length: 12 }, (_, m) => dateTimeLabel(Date.UTC(2026, m, 1), "|").split(" ")[1]);
    expect(all.join(",")).toBe(
      "Jan|00:00,Feb|00:00,Mar|00:00,Apr|00:00,May|00:00,Jun|00:00,Jul|00:00,Aug|00:00,Sep|00:00,Oct|00:00,Nov|00:00,Dec|00:00",
    );
  });
});
