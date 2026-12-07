import { ToggleButton, ToggleButtonGroup } from "react-aria-components";

interface SegmentedControlProps<V extends string> {
  value: V;
  onChange: (value: V) => void;
  options: ReadonlyArray<{ value: V; label: string }>;
  "aria-label": string;
}

/**
 * A compact row of mutually exclusive toggle buttons, for switching a chart
 * between a few views. Exactly one option is always selected.
 */
export function SegmentedControl<V extends string>({
  value,
  onChange,
  options,
  "aria-label": ariaLabel,
}: SegmentedControlProps<V>) {
  return (
    <ToggleButtonGroup
      aria-label={ariaLabel}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[value]}
      onSelectionChange={(keys) => {
        const [selected] = keys;
        if (selected !== undefined) {
          onChange(selected as V);
        }
      }}
      className="inline-flex overflow-hidden rounded-sm border border-gray-300 text-xs"
    >
      {options.map((option) => (
        <ToggleButton
          key={option.value}
          id={option.value}
          className="cursor-pointer border-l border-gray-300 first:border-l-0 px-2 py-0.5 text-gray-600 transition-colors hover:bg-gray-50 data-selected:bg-gray-700 data-selected:text-white data-selected:hover:bg-gray-700"
        >
          {option.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
