import { beforeEach, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { api } from "./api";
import { immichOrigin, shipToImmich } from "./immich";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
vi.mock("./api", () => ({ inTauri: true, api: { flushMarks: vi.fn() } }));
beforeEach(() => { vi.resetAllMocks(); });

it("detects an imported album through its native manifest", async () => {
  vi.mocked(invoke).mockResolvedValue("https://im.devonlabs.space");
  expect(await immichOrigin("/album")).toBe("https://im.devonlabs.space");
  expect(invoke).toHaveBeenCalledWith("immich_origin", { folder: "/album" });
});

it("flushes pending XMP before handing the deduplicated selection to Ship", async () => {
  vi.mocked(api.flushMarks).mockImplementation(() => {
    expect(invoke).not.toHaveBeenCalled();
    return Promise.resolve();
  });
  await shipToImmich("/album", ["/album/a.ARW", "/album/a.JPG", "/album/a.ARW"]);
  expect(api.flushMarks).toHaveBeenCalledOnce();
  expect(invoke).toHaveBeenCalledWith("immich_ship", { folder: "/album", paths: ["/album/a.ARW", "/album/a.JPG"] });
});

it("does not ship if pending sidecars cannot be saved", async () => {
  vi.mocked(api.flushMarks).mockRejectedValue(new Error("disk full"));
  await expect(shipToImmich("/album", ["/album/a.JPG"])).rejects.toThrow("disk full");
  expect(invoke).not.toHaveBeenCalled();
});
