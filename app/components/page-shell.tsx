import type { PropsWithChildren } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

type PageShellProps = PropsWithChildren<{
  /** Tailwind max-width of the main column. */
  width?: "2xl" | "3xl";
}>;

const mainWidth = {
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
} as const;

/**
 * Site header and footer around a centered text column, for the secondary
 * pages (info, feedback). The home page uses the same header and footer
 * around its own grid.
 */
export function PageShell({ width = "2xl", children }: PageShellProps) {
  return (
    <div className="pancake">
      <SiteHeader />

      <main className={`${mainWidth[width]} mx-auto px-4 py-8`}>
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
