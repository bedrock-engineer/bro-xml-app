/**
 * Raster basemaps and overlays offered by the map. All of them are part
 * of the style from startup and switch by layer visibility, so tiles stay
 * cached across on/off cycles. Overlays draw between the basemap and the
 * BRO points, in the order listed here.
 */

export type MapLayerLabelKey =
  | "mapBasemapTopo"
  | "mapBasemapTopoGray"
  | "mapBasemapAerial"
  | "mapBasemapOsm"
  | "mapBasemapGrb"
  | "mapOverlayAhn"
  | "mapOverlayBgt"
  | "mapOverlayBag"
  | "mapOverlayKadaster";

export interface RasterLayerDefinition {
  id: string;
  labelKey: MapLayerLabelKey;
  tiles: string;
  attribution: string;
  /** Zoom below which the service draws nothing useful. */
  minzoom?: number;
  /** Overlays that cover the whole map are drawn translucent. */
  opacity?: number;
  /** Shown in the layers popover while the overlay is on. */
  legend?: StepLegend;
}

/**
 * Classed colour legend for an overlay: `colors[i]` fills the class from
 * `breaks[i]` to `breaks[i + 1]`.
 */
export interface StepLegend {
  titleKey: "mapLegendAhnTitle";
  breaks: ReadonlyArray<number>;
  colors: ReadonlyArray<string>;
  /** Breaks to label under the bar. */
  ticks: ReadonlyArray<number>;
}

/**
 * Classes of the default style of the PDOK AHN `dtm_05m` WMS layer, in
 * metres relative to NAP. Colours sampled from the service's
 * GetLegendGraphic image, which is too tall to show as is.
 */
// prettier-ignore
const ahnLegend: StepLegend = {
  titleKey: "mapLegendAhnTitle",
  breaks: [
    -8, -7, -6, -5, -4, -3, -2.5, -2, -1.5, -1,
    -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4,
    4.5, 5, 6, 7, 8, 9, 10, 12, 14, 16,
    18, 20, 25, 30, 35, 40, 45, 50, 60, 70,
    80, 90, 100, 125, 150, 175, 200, 250, 300, 350,
  ],
  colors: [
    "#082d7b", "#08397b", "#084684", "#105284", "#105e84", "#106a8c",
    "#18768c", "#18838c", "#189294", "#219693", "#209e8b", "#18a283",
    "#18aa79", "#17b26a", "#10ba61", "#0fbe50", "#08c740", "#08cf31",
    "#07d02b", "#01db00", "#12df00", "#2be300", "#45e700", "#65eb00",
    "#7def00", "#97f300", "#b7f700", "#d1f700", "#f0fe00", "#fffa00",
    "#fff100", "#fee500", "#f7d600", "#f7ce08", "#f7c608", "#f7bd08",
    "#f6b410", "#efa510", "#efa110", "#ee9810", "#e78d18", "#e68421",
    "#dd7721", "#d66c29", "#d56829", "#ce6031", "#cd5831", "#c65439",
    "#c95942",
  ],
  ticks: [-8, 0, 5, 10, 20, 50, 100, 350],
};

const kadasterAttribution =
  'Kaartgegevens &copy; <a href="https://www.kadaster.nl/">Kadaster</a>';

/** Tile URL for a PDOK WMS layer, requested in web mercator tiles. */
function pdokWms(path: string, layer: string): string {
  return `https://service.pdok.nl/${path}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${layer}&STYLES=&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=256&HEIGHT=256&FORMAT=image/png&TRANSPARENT=true`;
}

export const basemaps: ReadonlyArray<RasterLayerDefinition> = [
  {
    id: "brt",
    labelKey: "mapBasemapTopo",
    tiles:
      "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/standaard/EPSG:3857/{z}/{x}/{y}.png",
    attribution: kadasterAttribution,
  },
  {
    id: "brt-grijs",
    labelKey: "mapBasemapTopoGray",
    tiles:
      "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/grijs/EPSG:3857/{z}/{x}/{y}.png",
    attribution: kadasterAttribution,
  },
  {
    id: "luchtfoto",
    labelKey: "mapBasemapAerial",
    tiles:
      "https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg",
    attribution: kadasterAttribution,
  },
  {
    id: "osm",
    labelKey: "mapBasemapOsm",
    tiles: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  {
    id: "grb",
    labelKey: "mapBasemapGrb",
    // Basiskaart Vlaanderen (GRB); KVP-only WMTS, GoogleMapsVL is the
    // EPSG:3857 tile matrix set
    tiles:
      "https://geo.api.vlaanderen.be/GRB/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=grb_bsk&STYLE=&FORMAT=image/png&TILEMATRIXSET=GoogleMapsVL&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}",
    attribution:
      'Basiskaart &copy; <a href="https://www.vlaanderen.be/digitaal-vlaanderen">Digitaal Vlaanderen</a>',
  },
];

export const overlays: ReadonlyArray<RasterLayerDefinition> = [
  {
    id: "ahn",
    labelKey: "mapOverlayAhn",
    tiles: pdokWms("rws/ahn/wms/v1_0", "dtm_05m"),
    attribution:
      '&copy; <a href="https://www.ahn.nl/">AHN</a> via <a href="https://www.pdok.nl/">PDOK</a>',
    opacity: 0.7,
    legend: ahnLegend,
  },
  {
    id: "bgt",
    labelKey: "mapOverlayBgt",
    tiles:
      "https://service.pdok.nl/lv/bgt/wmts/v1_0/achtergrondvisualisatie/EPSG:3857/{z}/{x}/{y}.png",
    attribution: kadasterAttribution,
    minzoom: 15,
  },
  {
    id: "bag",
    labelKey: "mapOverlayBag",
    tiles: pdokWms("lv/bag/wms/v2_0", "pand"),
    attribution: kadasterAttribution,
    minzoom: 16,
  },
  {
    id: "kadaster",
    labelKey: "mapOverlayKadaster",
    tiles:
      "https://service.pdok.nl/kadaster/kadastralekaart/wmts/v5_0/Kadastralekaart/EPSG:3857/{z}/{x}/{y}.png",
    attribution: kadasterAttribution,
    minzoom: 17,
  },
];

export type BasemapId = string;
export type OverlayId = string;

export const defaultBasemapId: BasemapId = "brt";

export function basemapLayerId(id: BasemapId): string {
  return `basemap-${id}`;
}

export function overlayLayerId(id: OverlayId): string {
  return `overlay-${id}`;
}
