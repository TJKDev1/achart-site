import { describe, expect, it } from "vitest";
import { detectOs, operatingSystems } from "./os.ts";

describe("detectOs", () => {
  it("reads the user agent", () => {
    expect(detectOs("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5)")).toBe("macOS");
    expect(detectOs("Mozilla/5.0 (X11; Linux x86_64)")).toBe("Linux");
    expect(detectOs("Mozilla/5.0 (Linux x86_64)")).toBe("Linux");
    expect(detectOs("Mozilla/5.0 (X11; CrOS x86_64)")).toBe("Linux");
    expect(detectOs("Mozilla/5.0 (Linux; Android 14)")).toBe("Windows");
    expect(detectOs("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("Windows");
    expect(detectOs("")).toBe("Windows");
  });

  it("lists the desktop systems", () => {
    expect(operatingSystems).toEqual(["Windows", "macOS", "Linux"]);
  });
});
