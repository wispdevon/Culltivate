import { describe, expect, it } from "vitest";
import { fontStack, validFont } from "./font";

describe("font selection", () => {
  it("defaults to the bundled offline font and respects saved choices", () => {
    expect(validFont(null).choice).toBe("space-grotesk");
    expect(validFont({ choice: "bad", family: "" }).choice).toBe("space-grotesk");
    expect(validFont({ choice: "system", family: "" }).choice).toBe("system");
    expect(validFont({ choice: "custom", family: "A, B" })).toEqual({ choice: "custom", family: "A, B" });
    expect(fontStack("system", "")).toContain("sans-serif");
    expect(fontStack("space-grotesk", "")).toMatch(/^"Space Grotesk"/);
  });
  it("treats custom families as one quoted family, with system fallback", () => {
    expect(fontStack("custom", "A, B")).toMatch(/^"A, B",/);
    expect(fontStack("custom", "")).toBe(fontStack("system", ""));
  });
});
