import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { useStrip } from "./strip";

/** Exercise real scroll events and React commits in the native web view. */
export async function checkStripScrolling(): Promise<void> {
  const starts = Float64Array.from({ length: 241 }, (_, i) => i * 180);
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:0;top:0;width:1200px;height:24px;pointer-events:none;z-index:-1";
  document.body.append(host);
  const root = createRoot(host);
  function Strip() {
    const { scroller, plane, base, from, to, bar } = useStrip({ starts, pad: 0, position: 0, anchor: 0 });
    return <div ref={scroller} style={{ width: 1200, height: 24, overflow: "hidden", position: "relative" }}>
      <div ref={plane} style={{ height: 1, position: "absolute" }}>
        {Array.from({ length: to - from }, (_, i) => from + i).map(i =>
          <div key={i} data-index={i} style={{ position: "absolute", left: starts[i] - base, width: 180, height: 1 }} />)}
      </div>
      {bar}
    </div>;
  }
  try {
    flushSync(() => root.render(<Strip />));
    const el = host.firstElementChild as HTMLDivElement;
    const offset = () => {
      const cell = el.firstElementChild!.firstElementChild as HTMLElement;
      return starts[Number(cell.dataset.index)] - (cell.getBoundingClientRect().left - el.getBoundingClientRect().left);
    };
    const covered = () => {
      const cells = el.firstElementChild!;
      const bounds = el.getBoundingClientRect();
      if (!cells.firstElementChild || !cells.lastElementChild ||
          cells.firstElementChild.getBoundingClientRect().left > bounds.left ||
          cells.lastElementChild.getBoundingClientRect().right < bounds.right) {
        throw new Error(`filmstrip has no rendered coverage at scroll offset ${offset()}`);
      }
    };
    const wheel = (init: WheelEventInit) => {
      const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, ...init });
      el.dispatchEvent(event);
      return event;
    };
    const moved = (init: WheelEventInit, distance: number) => {
      const before = offset();
      const event = wheel(init);
      if (!event.defaultPrevented || Math.abs(offset() - before - distance) > 1) {
        throw new Error("strip wheel must have one scrolling owner and preserve its delta");
      }
      covered();
    };
    moved({ deltaY: 10 }, 15);
    moved({ deltaX: 20, deltaY: 1 }, 20);
    moved({ deltaY: 2, deltaMode: 1 }, 48);
    moved({ deltaY: 1, deltaMode: 2 }, 1800);
    const beforeFractions = offset();
    for (let n = 0; n < 100; n++) wheel({ deltaY: 0.5 });
    if (Math.abs(offset() - beforeFractions - 75) > 1) throw new Error(`fractional wheel deltas were lost: ${offset()}`);
    for (const modifier of ["altKey", "ctrlKey", "metaKey"] as const) {
      const before = offset();
      // Observe the handoff above the strip, before desktop window shortcuts
      // get a chance to consume the modified event or zoom the whole test.
      let passedThrough = false;
      const observe = (event: WheelEvent) => {
        passedThrough = event[modifier] && !event.defaultPrevented;
        event.stopPropagation();
      };
      host.addEventListener("wheel", observe);
      const event = wheel({ deltaY: 10, [modifier]: true });
      host.removeEventListener("wheel", observe);
      if (!passedThrough || offset() !== before) {
        throw new Error(`strip failed to pass through ${modifier}: flag=${event[modifier]}, prevented=${event.defaultPrevented}, before=${before}, after=${offset()}`);
      }
    }
    for (let n = 0; n < 32; n++) {
      el.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: (n < 16 ? 1 : -1) * 1200 }));
      covered();
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      covered();
    }
    // Verify that jumps at either end of the virtual plane cover the viewport.
    for (const target of [25000, 500, 40000, 0]) {
      wheel({ deltaX: target - offset() });
      if (Math.abs(offset() - target) > 1) throw new Error(`filmstrip missed jump to ${target}`);
      covered();
    }
  } finally {
    flushSync(() => root.unmount());
    host.remove();
  }
}
