import type { StyleSpecification } from "@maplibre/maplibre-react-native";

const FONT = ["Noto Sans Regular"];
const NAME: any = ["coalesce", ["get", "name:en"], ["get", "name"]];
const zoom = (...stops: number[]): any => ["interpolate", ["exponential", 1.5], ["zoom"], ...stops];
const omt = (id: string, type: string, layer: string, rest: object): any => ({
  id, type, source: "omt", "source-layer": layer, ...rest,
});
const classIn = (...c: string[]): any => ["match", ["get", "class"], c, true, false];

const road = (id: string, classes: string[], color: string, width: any, minzoom = 0) =>
  omt(id, "line", "transportation", {
    minzoom,
    filter: classIn(...classes),
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": color, "line-width": width },
  });

const label = (id: string, layer: string, color: string, size: any, rest: any = {}) =>
  omt(id, "symbol", layer, {
    ...rest,
    layout: { "text-field": NAME, "text-font": FONT, "text-size": size, ...rest.layout },
    paint: { "text-color": color, "text-halo-color": "#112A4A", "text-halo-width": 1.5 },
  });

// OpenStreetMap class -> pin name. Unlisted places are hidden.
const PIN: any = [
  "match", ["get", "class"],
  ["restaurant", "fast_food"], "food",
  "cafe", "cafe",
  "lodging", "hotel",
  "hospital", "hospital",
  ["shop", "grocery", "clothing_store"], "shop",
  ["school", "college"], "school",
  "bus", "bus",
  "park", "park",
  "place_of_worship", "temple",
  "bank", "bank",
  "fuel", "fuel",
  "pharmacy", "pharmacy",
  "cinema", "cinema",
  "police", "police",
  ["sports_centre", "stadium"], "gym",
  "other",
];

export const NAVY_STYLE: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: { omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
  layers: [
    { id: "bg", type: "background", paint: { "background-color": "#17345A" } },
    omt("landuse", "fill", "landuse", {
      filter: classIn("school", "college", "university", "hospital", "commercial"),
      paint: { "fill-color": "#1F3D69" },
    }),
    omt("green", "fill", "landcover", {
      filter: classIn("grass", "wood"),
      paint: { "fill-color": "#15464F", "fill-opacity": 0.7 },
    }),
    omt("water", "fill", "water", { paint: { "fill-color": "#0E223B" } }),
    omt("river", "line", "waterway", {
      paint: { "line-color": "#0E223B", "line-width": zoom(10, 1, 18, 8) },
    }),
    road("path", ["path", "track"], "#27466F", zoom(14, 0.5, 18, 3), 14),
    road("minor", ["minor", "service"], "#2D5084", zoom(12, 0.5, 15, 3, 18, 12), 12),
    road("main", ["primary", "secondary", "tertiary"], "#36609A", zoom(8, 0.5, 15, 8, 18, 24)),
    road("highway", ["motorway", "trunk"], "#2C6A86", zoom(8, 1, 15, 12, 18, 32)),
    omt("buildings", "fill-extrusion", "building", {
      minzoom: 15,
      paint: {
        "fill-extrusion-color": "#24466F",
        "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6],
        "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
        "fill-extrusion-opacity": 0.85,
      },
    }),
    label("road-names", "transportation_name", "#C3D0E0", 12, {
      minzoom: 13, layout: { "symbol-placement": "line" },
    }),
    label("water-names", "waterway", "#6F9A9A", 13, {
      minzoom: 13, layout: { "symbol-placement": "line" },
    }),
    label("poi", "poi", "#A9C3D6", 12, {
  minzoom: 16, // was 15
  filter: ["all",
    classIn(
      "restaurant", "fast_food", "cafe", "lodging", "hospital",
      "shop", "grocery", "clothing_store", "school", "college",
      "bus", "park", "place_of_worship", "bank", "fuel",
      "pharmacy", "cinema", "police", "sports_centre", "stadium",
    ),
    ["<=", ["get", "rank"], 25], // lower = fewer pins
  ],
  layout: {
    "icon-image": PIN,
    "icon-anchor": "bottom",
    "icon-padding": 18,
    "symbol-sort-key": ["get", "rank"],
    "text-anchor": "top",
    "text-offset": [0, 0.2],
    "text-optional": true,
  },
}),
    label("places", "place", "#E3ECF7", zoom(8, 12, 15, 16), { maxzoom: 16 }),
  ],
};

const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services";
const esri = (service: string) => ({
  type: "raster" as const,
  tiles: [`${ESRI}/${service}/MapServer/tile/{z}/{y}/{x}`],
  tileSize: 256,
  maxzoom: 18,
});

export const SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    imagery: { ...esri("World_Imagery"), attribution: "Imagery © Esri, Maxar, Earthstar Geographics" },
    roads: esri("Reference/World_Transportation"),
    places: esri("Reference/World_Boundaries_and_Places"),
  },
  layers: [
    {
      id: "imagery", type: "raster", source: "imagery",
      paint: { "raster-saturation": 0.35, "raster-contrast": 0.15 },
    },
    { id: "roads", type: "raster", source: "roads" },
    { id: "places", type: "raster", source: "places" },
  ],
};

// Same map without place pins
export const CLEAN_STYLE: StyleSpecification = {
  ...NAVY_STYLE,
  layers: NAVY_STYLE.layers.filter((l) => l.id !== "poi"),
};