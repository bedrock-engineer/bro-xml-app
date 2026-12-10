import type { PropsWithChildren } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

type PageShellProps = PropsWithChildren<{
  /**
   * "2xl" and "3xl": a centered text column of that Tailwind max-width.
   * "sections": full-width bands like bedrock.engineer's pages; the children
   * bring their own .section-wrapper / .section.
   */
  width?: "2xl" | "3xl" | "sections";
}>;

const mainWidth = {
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
} as const;

/**
 * Site header and footer around the secondary pages (info, feedback). The
 * home page uses the same header and footer around its own grid.
 */
export function PageShell({ width = "2xl", children }: PageShellProps) {
  return (
    <div className="pancake">
      <SiteHeader />

      {width === "sections" ? (
        <main>{children}</main>
      ) : (
        <main className={`${mainWidth[width]} mx-auto px-4 pbs-8 pbe-12`}>
          {children}
        </main>
      )}

      <SiteFooter />
    </div>
  );
}
