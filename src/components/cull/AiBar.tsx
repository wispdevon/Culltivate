import { Eraser, PartyPopper, Trophy, Users, type LucideIcon } from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useStore } from "@/lib/store";
import type { ShootKind } from "@/lib/types";

const SHOOT_KINDS: { kind: ShootKind; label: string; Icon: LucideIcon }[] = [
  { kind: "events", label: "Events", Icon: PartyPopper },
  { kind: "portraits", label: "Portraits & family", Icon: Users },
  { kind: "sports", label: "Sports & dance", Icon: Trophy },
];

const button = "flex shrink-0 items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-[var(--ui-text-cccccc)] hover:bg-white/10 disabled:opacity-40";

/**
 * The AI's controls, opened from the AI button, which shows only with
 * Advanced AI on: shoot type and a way to clear AI colour labels.
 */
export function AiBar() {
  const busy = useStore((s) => s.autocullBusy);
  const kind = useStore((s) => s.autoCullKind);
  const current = SHOOT_KINDS.find((choice) => choice.kind === kind) ?? SHOOT_KINDS[0];
  const s = useStore.getState();
  const sep = <span className="h-[22px] w-px shrink-0 bg-[#383838]" />;

  return (
    // Never scrolls: when the window is too narrow the toolbar wraps it onto a line of its own,
    // and the button names give way to their icons first.
    <div className="ml-1.5 mr-1 flex shrink-0 items-center gap-1.5">
          <div
            role="group"
            aria-label="Shoot type"
            className="culling-mode-group flex shrink-0 rounded-md bg-foreground/[0.07]"
            onKeyDown={(event) => {
              // Keep native button activation ahead of the viewer shortcuts.
              if (event.key === " " || event.key === "Enter") event.stopPropagation();
            }}
          >
            {SHOOT_KINDS.map(({ kind: choice, label, Icon }) => (
              <Tooltip key={choice}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={label}
                    aria-pressed={current.kind === choice}
                    disabled={busy !== null}
                    onClick={() => { if (useStore.getState().autoCullKind !== choice) void s.setAutoCullKind(choice); }}
                    className="culling-tool flex size-8 items-center justify-center rounded-md text-[var(--ui-text-cccccc)] hover:bg-foreground/10 aria-pressed:bg-foreground/[0.13] aria-pressed:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-40"
                  >
                    <Icon aria-hidden="true" className="size-[15px]" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            ))}
          </div>
          {sep}
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" className={button} disabled={busy !== null} onClick={() => void s.clearAutoCull()}>
                <Eraser className="size-3.5" />
                <span className="sr-only">{busy === "clearing" ? "Clearing…" : "Clear labels"}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>Clear labels: remove the colour labels Auto-label set</TooltipContent>
          </Tooltip>
    </div>
  );
}
