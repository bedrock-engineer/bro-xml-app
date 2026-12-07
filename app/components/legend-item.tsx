import type { ReactNode } from "react";

interface LegendProps {
  children: ReactNode;
  className?: string;
}

/** A wrapping row of legend items, placed under a chart. */
export function Legend({ children, className }: LegendProps) {
  return (
    <div className={`flex flex-wrap gap-3 text-xs ${className ?? ""}`}>
      {children}
    </div>
  );
}

interface LegendItemProps {
  label: string;
  /** Fill colour of the default square swatch */
  color?: string;
  /** A custom swatch, for markers that aren't a filled square */
  swatch?: ReactNode;
  truncate?: boolean;
}

export function LegendItem({
  color,
  swatch,
  label,
  truncate = false,
}: LegendItemProps) {
  return (
    <div className="flex items-center gap-1">
      {swatch ?? (
        <div
          aria-hidden="true"
          className="size-4 border border-gray-300 shrink-0"
          style={{ backgroundColor: color }}
        />
      )}
      <span className={`text-gray-600${truncate ? " truncate max-w-32" : ""}`}>
        {label}
      </span>
    </div>
  );
}
