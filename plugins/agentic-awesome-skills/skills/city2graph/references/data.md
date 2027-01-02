# Data: Local Files and Overture Maps

Read this to find, load, and prepare input data: your own GIS files and tables, or open data for anywhere in the world from Overture Maps (roads, buildings, places, land use, water, administrative areas). GTFS, GBFS, and OpenStreetMap public transport are in `transportation.md`.

- [Functions](#functions)
- [Local files and tables](#local-files-and-tables)
- [Assemble a graph by hand](#assemble-a-graph-by-hand)
- [Combine sources](#combine-sources)
- [Overture Maps data types](#overture-maps-data-types)
- [Download Overture Maps](#download-overture-maps)
- [Roads from Overture Maps](#roads-from-overture-maps)
- [Places, zones, and water from Overture Maps](#places-zones-and-water-from-overture-maps)

Offline examples run in order and read `roads.gpkg`, `buildings.gpkg`, and `facilities.gpkg`.

## Functions

| Function | Key Parameters | Returns | Notes |
| :--- | :--- | :--- | :--- |
| `get_boundaries` | `place_name: str`, `user_agent="city2graph"` | `GeoDataFrame` | Looks up a place polygon through Nominatim (WGS84). Raises for places without a boundary, such as a station or an address. |
| `load_overture_data` | `area=None`, `place_name=None`, `types=None`, `output_dir="."`, `prefix=""`, `save_to_file=True`, `return_data=True`, `release=None`, `connect_timeout=None`, `request_timeout=None`, `use_stac=True`, `keep_outer_neighbors=False` | `dict[str, GeoDataFrame]` | Downloads Overture Maps layers (`"building"`, `"segment"`, `"connector"`, `"place"`, `"division_area"`, etc.). `area` is a polygon or `[min lon, min lat, max lon, max lat]`. Runs the `overturemaps` command, which must be on `PATH`. Writes files unless `save_to_file=False`. |
| `process_overture_segments` | `segments_gdf`, `get_barriers=True`, `connectors_gdf=None`, `threshold=1.0`, `*, travel_mode=None`, `get_speed=False` | `GeoDataFrame` | Splits segments at connectors. Pass `travel_mode` (`"car"`, `"bicycle"`, `"foot"`, `"bus"`, `"truck"`, `"motorcycle"`, `"hgv"`, `"hov"`, `"emergency"`, `"motor_vehicle"`, `"vehicle"`, `"all"`) to evaluate `access_restrictions`/`road_flags` and add `oneway` (`"both"`, `"forward"`, `"backward"`). Pass `get_speed=True` for `max_speed_kph`. Keep `travel_mode=None, get_barriers=True` for `morphological_graph`. |

## Local files and tables

Any source that GeoPandas reads can be used. Prepare it once, then pass it to the graph functions.

```python
import geopandas as gpd
import pandas as pd
import city2graph as c2g

crs = 27700  # a projected CRS in metres; gdf.estimate_utm_crs() suggests one
roads = gpd.read_file("roads.gpkg").to_crs(crs).explode(ignore_index=True)
buildings = gpd.read_file("buildings.gpkg").to_crs(crs)
facilities = gpd.read_file("facilities.gpkg").to_crs(crs)

# A table with coordinates
table = pd.DataFrame({"site": ["A", "B"], "lon": [-2.991, -2.989], "lat": [53.404, 53.405]})
sites = gpd.GeoDataFrame(
    table, geometry=gpd.points_from_xy(table["lon"], table["lat"]), crs=4326
).to_crs(crs)

for name, layer in {"roads": roads, "buildings": buildings, "facilities": facilities}.items():
    print(name, len(layer), layer.geom_type.unique(), (~layer.is_valid).sum(), "invalid")
```

- A file without a CRS needs `.set_crs(...)` with the CRS it was made in. `.to_crs(...)` converts and cannot guess.
- Put a stable unique ID in the index when results must be joined back later.
- Repair invalid polygons with `buildings.geometry.make_valid()`, then keep the polygon parts.

## Assemble a graph by hand

Nodes and edges that already exist as tables, such as pipes, cables, trade links, or a survey, need no builder.

```python
depots = sites.set_index("site")
links = pd.DataFrame({"source": ["A"], "target": ["B"], "lorries": [12]})
start = depots.geometry.loc[links["source"]].reset_index(drop=True)
end = depots.geometry.loc[links["target"]].reset_index(drop=True)
links = gpd.GeoDataFrame(links, geometry=start.shortest_line(end), crs=crs)
links = links.set_index(["source", "target"])  # endpoints must be IDs in the node index

nodes, edges, is_multi_layer = c2g.validate_gdf(depots, links)  # raises if inconsistent
```

The result works with every function that accepts `(nodes, edges)`.

## Combine sources

Local facilities on Overture streets, or an agency feed with municipal zones, need only a shared CRS. Keep each source as its own layer, and join layers with `bridge_nodes` or `group_nodes` (see `proximity.md`). When two sources describe the same object, such as local and Overture roads, use one of them for the network. Merging both duplicates streets and leaves gaps between them.

## Overture Maps data types

Global open data, with no account or key. Pass one or more types to `load_overture_data(types=[...])`.

| Type | Geometry | Use in a graph |
| :--- | :--- | :--- |
| `segment`, `connector` | Lines and points | Roads, paths, railways, and waterways. Request both for roads |
| `building`, `building_part` | Polygons | Urban form, homes or workplaces as origins. `height`, `num_floors`, and `class` are often missing |
| `place` | Points | Shops, services, schools, hospitals |
| `land_use`, `land_cover`, `land` | Mostly polygons | Parks and land-use classes as destinations or features |
| `water` | Polygons and lines | Removing water from catchments, rivers as barriers |
| `division_area`, `division`, `division_boundary` | Polygons, points, lines | Administrative areas and neighbourhoods as zones |
| `infrastructure` | Mixed | Bus stops, crossings, bridges, barriers |
| `address` | Points | Address-level origins, available in some countries only |
| `bathymetry` | Polygons | Rarely relevant to urban graphs |

Leaving out `types` downloads all of them.

## Download Overture Maps

<!-- requires-network -->
```python
import city2graph as c2g

raw = c2g.load_overture_data(
    area=[-2.995, 53.400, -2.980, 53.409],  # min lon, min lat, max lon, max lat in WGS84
    types=["segment", "connector", "building", "place", "land_use", "water", "division_area"],
    save_to_file=False,  # True writes one GeoJSON file per type
)  # dictionary {type: GeoDataFrame} in EPSG:4326
layers = {name: table.to_crs(27700) for name, table in raw.items()}

boundary = c2g.get_boundaries("Leeds, UK")  # polygon of a named place, for use as area=
```

| Area given as | Result |
| :--- | :--- |
| Bounding box list | Every feature that touches the box, uncut. Administrative areas can extend far beyond it |
| Polygon, GeoSeries, or GeoDataFrame | Other layers are cut at the boundary. Roads are kept only when they lie fully inside, unless `keep_outer_neighbors=True` |
| `place_name="Leeds, UK"` | As for a polygon. The place needs a boundary, such as a city or district. Use a box for a station or an address |

- The download calls the `overturemaps` command, which must be on `PATH`. It is installed with City2Graph, so activate the environment before running Python.
- Include a margin of at least the longest distance or time considered. People cross the boundary, and the nearest facility may lie outside.
- Record the release, which `overturemaps releases latest` prints. `release="YYYY-MM-DD.0"` fixes it, and only the most recent releases stay available, so save the files used in a study.
- For a whole city, request only the types needed and expect minutes. For a larger region, download several boxes, save each one, and join them with `drop_duplicates("id")`, because features on a shared side arrive in both.

## Roads from Overture Maps

<!-- requires-network -->
```python
from collections.abc import Iterable

roads = c2g.process_overture_segments(
    layers["segment"],
    connectors_gdf=layers["connector"],  # splits roads at junctions
    travel_mode="car",
    get_speed=True,  # adds max_speed_kph, already converted from mph
    get_barriers=False,
)
no_cars = ["footway", "path", "steps", "pedestrian", "cycleway", "bridleway", "track", "unknown"]
roads = roads[~roads["class"].isin(no_cars)]
roads["name"] = roads["names"].str["primary"]
roads["ref"] = [  # motorways often have a number and no name, and the first route can be empty
    next((route["ref"] for route in routes if route.get("ref")), None)
    if isinstance(routes, Iterable) and not isinstance(routes, (str, bytes))
    else None
    for routes in roads["routes"]
]


def closed_backward(rules):
    """Return True when a road is closed to everyone against its drawn direction."""
    if not isinstance(rules, Iterable) or isinstance(rules, (str, bytes)):
        return False
    for rule in rules:
        when = {key: value for key, value in (rule.get("when") or {}).items() if value is not None}
        whole = rule.get("between") is None
        if rule["access_type"] == "denied" and when == {"heading": "backward"} and whole:
            return True
    return False


# A later rule such as "motor vehicles allowed" can hide the one-way rule, mostly on motorways
one_way = roads["access_restrictions"].map(closed_backward)
# Check exceptions and conflicts in the source before applying a correction.
# Motorway classification alone cannot determine permitted directions.
roads.loc[one_way & (roads["oneway"] == "both"), "oneway"] = "forward"

nodes, edges = c2g.segments_to_graph(roads, directed=True, oneway_col="oneway")

# Fill missing speed limits by road class, which is better than one value for all
typical = edges.groupby("class")["max_speed_kph"].transform("median")
speed = edges["max_speed_kph"].fillna(typical).fillna(30)
if not speed.between(0, float("inf"), inclusive="neither").all():
    raise ValueError("Verify nonpositive or nonfinite speed limits")
edges["drive_sec"] = edges.length / (speed / 3.6)
print(f"{edges['max_speed_kph'].notna().mean():.0%} of edges have a posted limit")
```

| Purpose | Arguments |
| :--- | :--- |
| Driving, cycling, buses, lorries | `travel_mode="car"`, `"bicycle"`, `"bus"`, `"truck"`. Adds `oneway` and drops roads closed to that mode |
| Walking | `travel_mode="foot"`, then `segments_to_graph(roads, directed=False)` |
| Urban form | No `travel_mode`, with `get_barriers=True`. Adds `barrier_geometry` and keeps the paths that enclose blocks |
| Railways and waterways | Select `segment` rows by `subtype`, which is `"road"`, `"rail"`, or `"water"` |

`travel_mode` applies the access rules in the data. Paths without such a rule stay in a car network, so check `roads["class"].value_counts()` and filter as above. Turn restrictions are not modelled.

Bridges, tunnels, and roads under construction are marked in `road_flags`, often for a part of a segment only. Compare that part with the piece kept after splitting:

```python
from collections.abc import Iterable
import pandas as pd


def flagged(roads, flag):
    """Return True for each piece that a flag such as "is_bridge" covers at least partly."""

    def covered(rules, start, end):
        if not isinstance(rules, Iterable) or isinstance(rules, (str, bytes)):
            return False
        for rule in rules:
            low, high = (0, 1) if rule.get("between") is None else rule["between"]
            if flag in (rule.get("values") or ()) and low < end and high > start:
                return True
        return False

    starts = roads.get("split_from", pd.Series(0.0, index=roads.index)).fillna(0)
    ends = roads.get("split_to", pd.Series(1.0, index=roads.index)).fillna(1)
    spans = zip(roads["road_flags"], starts, ends)
    return pd.Series([covered(*span) for span in spans], index=roads.index)


# edges["is_bridge"] = flagged(edges, "is_bridge")
```

Columns that hold lists, such as `road_flags` and `connectors`, can fail on export. Drop them before writing a file.

One download serves several purposes. Process it once for each. Continue with `morphology.md` for the graph and `utils.md` for routing.

## Places, zones, and water from Overture Maps

<!-- requires-network -->
```python
places = layers["place"]
places["name"] = places["names"].str["primary"]
print(places["basic_category"].value_counts().head(30))  # choose category values from this list
restaurants = places[
    (places["basic_category"] == "restaurant")
    & (places["confidence"] > 0.7)
    & (places["operating_status"] != "permanently_closed")
]

areas = layers["division_area"]
areas = areas[(areas["class"] == "land") & (areas["subtype"] == "neighborhood")]
water = layers["water"][layers["water"].geom_type.isin(["Polygon", "MultiPolygon"])]
# catchment.overlay(water[["geometry"]], how="difference") removes water from a catchment
```

- Categories are assigned automatically and contain errors. Check small sets, such as hospitals, by name.
- `land_use` with `class == "hospital"`, `"school"`, or `"park"` gives sites as polygons, which can complete or check the points in `place`.
- Neighbourhood polygons exist in some cities only. Use official zones from a local file where they are missing, or assign homes to the closest `division` point with `sjoin_nearest`, and call the result areas around a place name.
- Check any `division_area` polygon on a map. Some are rough outlines with a few corners.
- `taxonomy` holds the detailed hierarchy. Column names change between releases, so print `places.columns` when one is missing.
