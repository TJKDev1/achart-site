import { describe, expect, it } from "vitest";
import { desktopOs, detectOs, operatingSystems } from "./os.ts";

const agents = {
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5)",
  linux: "Mozilla/5.0 (X11; Linux x86_64)",
  bareLinux: "Mozilla/5.0 (Linux x86_64)",
  x11: "Mozilla/5.0 (X11; FreeBSD amd64)",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
  chromeOs: "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0)",
  android: "Mozilla/5.0 (Linux; Android 14)",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
  ipad: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)",
  ipod: "Mozilla/5.0 (iPod touch; CPU iPhone OS 12_0 like Mac OS X)",
  windowsPhone: "Mozilla/5.0 (Windows Phone 10.0; Android 6.0.1)",
};

describe("desktopOs", () => {
  it("reads a desktop user agent", () => {
    expect(desktopOs(agents.mac)).toBe("macOS");
    expect(desktopOs(agents.linux)).toBe("Linux");
    expect(desktopOs(agents.bareLinux)).toBe("Linux");
    expect(desktopOs(agents.x11)).toBe("Linux");
    expect(desktopOs(agents.windows)).toBe("Windows");
  });

  it("names nothing on phones, tablets, ChromeOS and the unknown", () => {
    for (const agent of [
      agents.chromeOs,
      agents.android,
      agents.iphone,
      agents.ipad,
      agents.ipod,
      agents.windowsPhone,
      "",
      "curl/8.0",
    ]) {
      expect(desktopOs(agent)).toBeUndefined();
    }
  });
});

describe("detectOs", () => {
  it("offers the desktop OS, Linux on ChromeOS, and Windows otherwise", () => {
    expect(detectOs(agents.mac)).toBe("macOS");
    expect(detectOs(agents.linux)).toBe("Linux");
    expect(detectOs(agents.chromeOs)).toBe("Linux");
    expect(detectOs(agents.android)).toBe("Windows");
    expect(detectOs(agents.iphone)).toBe("Windows");
    expect(detectOs("")).toBe("Windows");
  });

  it("lists the desktop systems", () => {
    expect(operatingSystems).toEqual(["Windows", "macOS", "Linux"]);
  });
});
