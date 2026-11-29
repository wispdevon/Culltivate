import { Check, Circle } from "lucide-react";

export function HistorySelection({ label, selected, disabled, onToggle }: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onToggle}
      className="home-history-select absolute left-2.5 top-2.5 flex size-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
    >
      {selected ? (
        <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-3.5" strokeWidth={2.5} />
        </span>
      ) : <Circle className="size-5" aria-hidden="true" />}
    </button>
  );
}
