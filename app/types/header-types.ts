import type { ReactNode } from "react";

export interface HeaderItem {
  label: string;
  /** Usually text; GEF column and child-file listings are small tables */
  value: ReactNode;
  /** Longer explanation shown on hover, e.g. the official BRO code description */
  description?: string | null;
}

export interface HeaderSection {
  id: string;
  title: string;
  items: Array<HeaderItem>;
}
