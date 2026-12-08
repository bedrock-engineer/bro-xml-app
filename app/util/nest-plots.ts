export interface NestedPlotPanel {
  /** The Observable Plot node, or null to leave an empty column. */
  plot: SVGSVGElement | HTMLElement | null;
  width: number;
}

/**
 * Nest Observable Plot panels side by side into one parent SVG, so a row of
 * tracks sharing a depth axis renders, and downloads, as a single figure.
 * Panels are placed left to right in the given order; each one advances the
 * x offset by its width, also when its plot is null.
 */
export function nestPlots(
  panels: Array<NestedPlotPanel>,
  height: number,
): SVGSVGElement {
  const totalWidth = panels.reduce((sum, panel) => sum + panel.width, 0);

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", String(totalWidth));
  svg.setAttribute("height", String(height));
  svg.setAttribute("viewBox", `0 0 ${totalWidth} ${height}`);
  svg.style.backgroundColor = "white";
  // Allow tooltips from the outer columns to paint past the parent viewport too.
  svg.style.overflow = "visible";

  let xOffset = 0;

  for (const { plot, width } of panels) {
    if (plot) {
      // Plot returns an <svg> unless it adds a legend or caption, which these
      // panels don't.
      const childSvg = plot as SVGSVGElement;
      childSvg.setAttribute("x", String(xOffset));
      childSvg.setAttribute("y", "0");
      childSvg.removeAttribute("viewBox");
      // Nested <svg> viewports clip their overflow by default (UA stylesheet
      // `svg:not(:root) { overflow: hidden }`), which cuts off any tooltip wider
      // than this narrow column. Let the tip paint past the column edge instead.
      childSvg.style.overflow = "visible";
      // Later columns paint on top, so a hovered column's tip would be covered
      // by its right-hand neighbours. Raise the column to the end of the paint
      // order while it's hovered so its tip stays on top.
      childSvg.addEventListener("pointerenter", () => {
        svg.append(childSvg);
      });
      svg.append(childSvg);
    }

    xOffset += width;
  }

  return svg;
}
