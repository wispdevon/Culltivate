import { expect, it, vi } from "vitest";
import { DEFAULTS, installShortcuts, loadBindings } from "./shortcuts";
import { exportSettings, parseSettingsImport } from "./settings-transfer";

it("offers zoom to edge unbound and round-trips an assigned binding", () => {
  expect(DEFAULTS.zoomEdge).toEqual({ code: "" });
  expect(loadBindings().zoomEdge.code).toBe("");
  const shortcuts = { zoomEdge: { code: "KeyB", shift: true } };
  expect(parseSettingsImport(exportSettings({ shortcuts }))).toEqual({ shortcuts });
});

it.each([
  { key: " ", code: "Space" },
  { key: "Enter", code: "Enter" },
])("leaves $code to the focused welcome-screen button", ({ key, code }) => {
  const eventTarget = new EventTarget();
  const button = { tagName: "BUTTON", closest: (selector: string) => selector === "button" ? button : null };
  const event = Object.assign(new Event("keydown", { cancelable: true }), {
    key,
    code,
    getModifierState: () => false,
  });
  Object.defineProperty(event, "target", { value: button });
  vi.stubGlobal("window", eventTarget);
  vi.stubGlobal("document", { querySelector: () => null });
  const stop = installShortcuts(() => ({ ...DEFAULTS, zoomCentre: { code } }), () => false);
  try {
    eventTarget.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  } finally {
    stop();
    vi.unstubAllGlobals();
  }
});
