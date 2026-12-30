import { CLEAN_STYLE, NAVY_STYLE, SATELLITE_STYLE } from "@/styles/mapStyle";
import { Camera, GeoJSONSource, Images, Layer, Map, Marker, type CameraRef, type MapRef } from "@maplibre/maplibre-react-native";
import Ionicons from "@react-native-vector-icons/ionicons";
import { useRef, useState, type ComponentProps } from "react";
import { Alert, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

type LngLat = [number, number];
type Listing = { id: string; lngLat: LngLat; price: string };
type Props = {
  listings?: Listing[];
  onSearchArea?: (bounds: number[]) => void;
  onSelectListing?: (id: string) => void;
};

const PINS = {
  food: require("../../../assets/pins/food.png"),
  cafe: require("../../../assets/pins/cafe.png"),
  hotel: require("../../../assets/pins/hotel.png"),
  hospital: require("../../../assets/pins/hospital.png"),
  shop: require("../../../assets/pins/shop.png"),
  school: require("../../../assets/pins/school.png"),
  bus: require("../../../assets/pins/bus.png"),
  park: require("../../../assets/pins/park.png"),
  temple: require("../../../assets/pins/temple.png"),
  bank: require("../../../assets/pins/bank.png"),
  fuel: require("../../../assets/pins/fuel.png"),
  pharmacy: require("../../../assets/pins/pharmacy.png"),
  cinema: require("../../../assets/pins/cinema.png"),
  police: require("../../../assets/pins/police.png"),
  gym: require("../../../assets/pins/gym.png"),
  other: require("../../../assets/pins/other.png"),
};

// Ray casting: is the point inside the drawn shape?
const inside = ([x, y]: LngLat, ring: LngLat[]) =>
  ring.reduce((hit, [ax, ay], i) => {
    const [bx, by] = ring[(i + ring.length - 1) % ring.length];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !hit : hit;
  }, false);

const START: LngLat = [85.3305, 27.7125];

export default function Search({ listings = [], onSearchArea, onSelectListing }: Props) {
  const camera = useRef<CameraRef>(null);
  const view = useRef<{ center: LngLat; bounds?: number[] }>({ center: START });
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState<LngLat | null>(null);
  const [satellite, setSatellite] = useState(false);
  const [tilted, setTilted] = useState(false);
  const [moved, setMoved] = useState(false);

  const map = useRef<MapRef>(null);
  const [places, setPlaces] = useState(true);
  const [drawing, setDrawing] = useState(false);
  const [line, setLine] = useState<LngLat[]>([]);
  const [area, setArea] = useState<LngLat[] | null>(null);
  const stroke = useRef<Promise<LngLat>[]>([]);
  const last = useRef([0, 0]);

  const addPoint = (x: number, y: number) => {
    if (!map.current || Math.hypot(x - last.current[0], y - last.current[1]) < 8) return;
    last.current = [x, y];
    const current = stroke.current;
    current.push(map.current.unproject([x, y]));
    Promise.all(current).then((pts) => current === stroke.current && setLine(pts));
  };

  const clearArea = () => {
    stroke.current = [];
    last.current = [0, 0];
    setLine([]);
    setArea(null);
  };

  const applyArea = () => {
    if (line.length < 3) return Alert.alert("Draw an area", "Circle where you want to live.");
    setArea(line);
    setDrawing(false);
  };

  const shown = area ? listings.filter((l) => inside(l.lngLat, area)) : listings;

  const searchPlace = async () => {
    if (!query.trim()) return;
    Keyboard.dismiss();
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query.trim())}`,
        { headers: { "User-Agent": "Rentiva/1.0" } }
      );
      if (!res.ok) throw new Error();
      const [hit] = await res.json();
      if (!hit) return Alert.alert("Place not found", "Try a different name.");
      const coords: LngLat = [Number(hit.lon), Number(hit.lat)];
      setPlace(coords);
      camera.current?.flyTo({ center: coords, zoom: 15, duration: 1500 });
    } catch {
      Alert.alert("Search failed", "Check your internet and try again.");
    }
  };

  const toggleTilt = () => {
    camera.current?.easeTo({
      center: view.current.center,
      pitch: tilted ? 0 : 55,
      zoom: tilted ? 15 : 16.5,
      duration: 800,
    });
    setTilted(!tilted);
  };

  const button = (icon: ComponentProps<typeof Ionicons>["name"], name: string, onPress: () => void, on = false) => (
    <Pressable
      style={[styles.button, on && styles.buttonOn]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={name}
    >
      <Ionicons name={icon} size={22} color="#F8FAFC" />
    </Pressable>
  );

  return (
    <View style={styles.fill}>
      <Map
        ref={map}
        style={styles.fill}
        logo={false}
        compass
        compassHiddenFacingNorth={true}
        compassPosition={{ top: 70, left: 22 }}
        mapStyle={satellite ? SATELLITE_STYLE : places ? NAVY_STYLE : CLEAN_STYLE}
        onRegionDidChange={(e) => {
          const { center, bounds, userInteraction } = e.nativeEvent;
          view.current = { center, bounds };
          if (userInteraction) setMoved(true);
        }}
      >
        <Images images={PINS} />
        <Camera ref={camera} initialViewState={{ center: START, zoom: 15 }} />
        {line.length > 1 && (
          <GeoJSONSource
            id="area"
            data={{
              type: "Feature",
              properties: {},
              geometry: drawing
                ? { type: "LineString", coordinates: line }
                : { type: "Polygon", coordinates: [[...line, line[0]]] },
            }}
          >
            <Layer id="area-fill" type="fill" paint={{ "fill-color": "#64B5FF", "fill-opacity": 0.2 }} />
            <Layer id="area-line" type="line" paint={{ "line-color": "#64B5FF", "line-width": 3 }} />
          </GeoJSONSource>
        )}
        {shown.map((l) => (
          <Marker key={l.id} lngLat={l.lngLat} onPress={() => onSelectListing?.(l.id)}>
            <View style={styles.price}>
              <Text style={styles.priceText}>{l.price}</Text>
            </View>
          </Marker>
        ))}
        {place && (
          <Marker lngLat={place}>
            <View style={styles.pin} />
          </Marker>
        )}
      </Map>

      {drawing && (
        <>
          <View
            style={StyleSheet.absoluteFill}
            onStartShouldSetResponder={() => true}
            onResponderTerminationRequest={() => false}
            onResponderGrant={(e) => {
              clearArea();
              addPoint(e.nativeEvent.locationX, e.nativeEvent.locationY);
            }}
            onResponderMove={(e) => addPoint(e.nativeEvent.locationX, e.nativeEvent.locationY)}
          />
          <View style={[styles.searchBar, { justifyContent: "space-between" }]}>
            <Text style={styles.action} onPress={() => { clearArea(); setDrawing(false); }}>Cancel</Text>
            <Text style={styles.action} onPress={clearArea}>Clear</Text>
            <Text style={styles.action} onPress={applyArea}>Apply</Text>
          </View>
        </>
      )}

      {!drawing && (<>
      <Pressable
        style={styles.filter}
        onPress={() => Alert.alert("Filters", "Coming soon")}
        accessibilityRole="button"
        accessibilityLabel="Filters"
      >
        <Ionicons name="options-outline" size={24} color="#64B5FF" style={{ transform: [{ rotate: "90deg" }] }} />
      </Pressable>
      <View style={[styles.searchBar, { left: 80 }]}>
        <Ionicons name="search" size={20} color="#9FB3C8" />
        <TextInput
          style={styles.input}
          placeholder="Search area or landmark"
          placeholderTextColor="#9FB3C8"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={searchPlace}
          returnKeyType="search"
        />
        {query !== "" && (
          <Pressable hitSlop={12} accessibilityLabel="Clear search" onPress={() => { setQuery(""); setPlace(null); }}>
            <Ionicons name="close-circle" size={20} color="#9FB3C8" />
          </Pressable>
        )}
      </View>

      {moved && onSearchArea && view.current.bounds && (
        <Pressable
          style={styles.searchHere}
          onPress={() => { onSearchArea(view.current.bounds!); setMoved(false); }}
        >
          <Text style={styles.searchHereText}>Search here</Text>
        </Pressable>
      )}

      <View style={styles.controls}>
        {button("globe-outline", "Satellite view", () => setSatellite(!satellite), satellite)}
        {button("cube-outline", "3D view", toggleTilt, tilted)}
        {button(places ? "eye-outline" : "eye-off-outline", "Show places", () => setPlaces(!places))}
        {button("pencil", "Draw search area", () => { clearArea(); setDrawing(true); }, !!area)}
      </View>
      </>)}
    </View>
  );
}

const shadow = { elevation: 6, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } };

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: "#17345A" },
  searchBar: { position: "absolute", top: 56, left: 16, right: 16, height: 52, borderRadius: 26, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#22252D", ...shadow },
  input: { flex: 1, color: "#F8FAFC", fontSize: 16, paddingVertical: 0 },
  searchHere: { position: "absolute", top: 120, alignSelf: "center", paddingHorizontal: 22, paddingVertical: 12, borderRadius: 24, backgroundColor: "#22252D", borderWidth: 1, borderColor: "#6B7280", ...shadow },
  action: { color: "#64B5FF", fontSize: 17, fontWeight: "700", padding: 8 },
  searchHereText: { color: "#fff", fontWeight: "700" },
  controls: { position: "absolute", left: 16, bottom: 32, flexDirection: "row", gap: 12 },
  button: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", backgroundColor: "#22252D", ...shadow },
  buttonOn: { backgroundColor: "#2563EB" },
  price: { backgroundColor: "#64B5FF", borderColor: "#fff", borderWidth: 2, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 },
  priceText: { color: "#06182D", fontWeight: "800", fontSize: 13 },
  pin: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#F2525D", borderWidth: 4, borderColor: "#fff" },
  filter: { position: "absolute", top: 56, left: 16, width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", backgroundColor: "#22252D", ...shadow },
});