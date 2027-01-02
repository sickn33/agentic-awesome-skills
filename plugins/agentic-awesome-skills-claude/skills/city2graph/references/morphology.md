# Morphology: Streets, Buildings, and Urban Form

Read this to turn road lines into a street network, or to relate buildings, the space around them, and streets to each other. Every routing task starts with `segments_to_graph`.

- [Functions](#functions)
- [Streets as a graph](#streets-as-a-graph)
- [Walking or driving: choose the direction](#walking-or-driving-choose-the-direction)
- [Buildings and streets in one graph](#buildings-and-streets-in-one-graph)
- [Several study radii](#several-study-radii)
- [From Overture Maps](#from-overture-maps)
- [One relation at a time](#one-relation-at-a-time)

Examples run in order and read `roads.gpkg` (LineStrings with `street_id`, `name`, `oneway`, `speed_kph`, and non-null boolean `is_bridge` and `is_tunnel` fields) and `buildings.gpkg` (footprint polygons).

## Functions

| Function | Key Parameters | Returns | Notes |
| :--- | :--- | :--- | :--- |
| `morphological_graph` | `buildings_gdf`, `segments_gdf`, `center_point=None`, `distance=None`, `clipping_buffer=inf`, `extent_buffer=100.0`, `limit=None`, `primary_barrier_col="barrier_geometry"`, `contiguity="queen"`, `keep_buildings=False`, `keep_segments=True`, `tolerance=1e-6`, `include_unenclosed_buildings=False`, `as_nx=None`, `duplicate_edges=False`, `non_movement_barrier_col=None`, `tessellation_fallback=False`, `tessellation_n_jobs=-1` | `(nodes_dict, edges_dict)` or `nx.Graph` | Heterogeneous graph with node types `"place"` and `"movement"` and edge types `("place", "touched_to", "place")`, `("movement", "connected_to", "movement")`, `("place", "faced_to", "movement")`. Set `primary_barrier_col=None` when street segments lack a barrier column. |
| `morphological_graphs` | `buildings_gdf`, `segments_gdf`, `distances: list[float] \| tuple[float, ...]`, same options as `morphological_graph` | `dict[float, graph]` | Builds morphological graphs for multiple radial distances in one shared tessellation pass. |
| `segments_to_graph` | `segments_gdf`, `multigraph=True`, `directed=True`, `as_nx=None`, `*, oneway_col=None` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | Junctions become nodes and segments become edges. Use `directed=False` for two-way networks. **The default `directed=True` without `oneway_col` makes every street one-way in its drawn direction.** MultiLineStrings are dropped, so explode them first. With `directed=True` and `oneway_col="oneway"`, expands `"both"` into forward and geometry-reversed (`reversed=True`) edges, emits single arcs for `"forward"`/`"backward"`, and omits `"none"`/`"closed"`. Also accepts OSM-style oneway tags (`"yes"`, `"-1"`, `True`, `False`). |
| `place_to_place_graph` | `place_gdf`, `group_col=None`, `contiguity="queen"`, `as_nx=None`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | Polygon contiguity graph across place cells. |
| `place_to_movement_graph` | `place_gdf`, `movement_gdf`, `primary_barrier_col=None`, `tolerance=1e-6`, `as_nx=None`, `max_connection_distance=inf`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | Links place polygons to nearby street segments. |
| `movement_to_movement_graph` | `movement_gdf`, `as_nx=None`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | Dual-like topological connectivity between touching movement segments. |

## Streets as a graph

```python
import geopandas as gpd
import city2graph as c2g

crs = 27700  # a projected CRS in metres for the study area
roads = gpd.read_file("roads.gpkg").to_crs(crs)
roads = roads.explode(ignore_index=True)  # MultiLineStrings are otherwise dropped

nodes, edges = c2g.segments_to_graph(roads, directed=False)
main_nodes, main_edges = c2g.remove_isolated_components((nodes, edges))
share = main_edges.length.sum() / edges.length.sum()
print(f"{len(nodes)} junctions, {len(edges)} streets, {share:.0%} of length is connected")
```

Streets connect only where line **ends** share the same coordinates. If the connected share is low, look for these causes:

| Cause | Remedy |
| :--- | :--- |
| Lines cross without being split there | Split at crossings, as below |
| Small gaps between ends | `roads.geometry = roads.geometry.set_precision(0.1)` snaps coordinates to a 10 cm grid |
| The data really has separate parts, such as islands | Keep the main part, or analyse each part |

```python
import shapely

# Split lines where they cross. Leave bridges and tunnels out, or they join the road below
surface = roads[~(roads["is_bridge"] | roads["is_tunnel"])]
pieces = gpd.GeoDataFrame(geometry=list(shapely.node(surface.union_all()).geoms), crs=surface.crs)
middle = pieces.set_geometry(pieces.interpolate(0.5, normalized=True))
source = middle.sjoin_nearest(surface.reset_index(names="row"))["row"]
pieces["row"] = source[~source.index.duplicated()]
split = pieces.join(surface.drop(columns="geometry"), on="row").drop(columns="row")
```

## Walking or driving: choose the direction

| Movement | Build the graph | Route with |
| :--- | :--- | :--- |
| Walking, or any two-way network | `segments_to_graph(roads, directed=False)` | `directed=False` |
| Driving or cycling with one-way streets | `segments_to_graph(roads, directed=True, oneway_col="oneway")` | `directed=True` |

**Do not use `directed=True` without `oneway_col`.** `directed=True` is the default, and on its own it turns every street into a one-way street in the direction it was drawn. Results look plausible, with longer distances and missing pairs.

`oneway_col` accepts `"both"`, `"forward"`, and `"backward"`, and OpenStreetMap values such as `"yes"`, `"no"`, and `"-1"`. Keep unknown direction separate. Only assume two-way movement in an explicitly labelled scenario.

```python
walk_nodes, walk_edges = main_nodes, main_edges
walk_edges["walk_sec"] = walk_edges.length / 1.25  # 4.5 km/h

drive_nodes, drive_edges = c2g.segments_to_graph(roads, directed=True, oneway_col="oneway")
speed = drive_edges["speed_kph"]
if not speed.dropna().between(0, float("inf"), inclusive="neither").all():
    raise ValueError("Check invalid speed limits")
print(f"{speed.isna().mean():.0%} of streets have no speed and use 30 km/h")
drive_edges["drive_sec"] = drive_edges.length / (speed.fillna(30) / 3.6)
drive_nodes, drive_edges = c2g.remove_isolated_components(
    (drive_nodes, drive_edges), directed=True, connectivity="strong"
)  # drops streets that can be entered but not left
```

Fill missing values in the cost column. `network_costs` rejects them, and `create_isochrone` quietly stops at those streets. Posted speeds give free-flow times. Reduce them or add a junction delay when typical times are needed.

## Buildings and streets in one graph

`morphological_graph` divides the space enclosed by streets into one cell per building and returns a two-layer graph.

| Layer or relation | Meaning |
| :--- | :--- |
| `"place"` nodes | Tessellation cells, the private space around buildings. Polygons are in `tessellation_geometry` |
| `"movement"` nodes | Street segments. Lines are in `segment_geometry` |
| `("place", "touched_to", "place")` | Cells that share a border in the same block |
| `("place", "faced_to", "movement")` | Cells that touch a street |
| `("movement", "connected_to", "movement")` | Streets that meet |

**The active geometry of both layers is a centre point.** Its area and length are 0, so switch to the full shape before measuring, mapping, or joining.

```python
import geopandas as gpd
import city2graph as c2g

crs = 27700
buildings = gpd.read_file("buildings.gpkg").to_crs(crs)
buildings = buildings[buildings.geom_type.isin(["Polygon", "MultiPolygon"])]
roads = gpd.read_file("roads.gpkg").to_crs(crs).explode(ignore_index=True)

# Lines without a boundary stay in the street network, but divide no block and are not faced
no_frontage = roads["is_bridge"] | roads["is_tunnel"]  # check crossings and mapped pavements too
roads["boundary"] = gpd.GeoSeries(roads.geometry.where(~no_frontage, None), crs=crs)

nodes, edges = c2g.morphological_graph(
    buildings,
    roads,
    primary_barrier_col="boundary",  # None uses every street line as a block boundary
    keep_buildings=True,  # adds the building columns and "building_geometry"
)
# One row per cell: a cell that holds several buildings is repeated for each of them
cells = nodes["place"][~nodes["place"].index.duplicated()]
cells = cells.set_geometry("tessellation_geometry").drop(columns=["geometry", "building_geometry"])
streets = nodes["movement"].set_geometry("segment_geometry").drop(columns=["geometry", "boundary"])

# Share of each cell that is built on
footprints = gpd.GeoDataFrame(geometry=[buildings.union_all()], crs=crs).explode(ignore_index=True)
built = gpd.overlay(cells[["tessellation_geometry"]].reset_index(), footprints)
cells["cell_m2"] = cells.area
cells["built_m2"] = built.area.groupby(built["place_id"]).sum()
cells["built_m2"] = cells["built_m2"].fillna(0)

# Streets by the number of built cells that face them, and how densely those are built
faced = edges[("place", "faced_to", "movement")].index.to_frame(index=False)
faced = faced.merge(cells[["cell_m2", "built_m2"]], left_on="place_id", right_index=True)
faced["street"] = faced["movement_id"].map(streets["name"])
faced = faced[faced["built_m2"] > 0].drop_duplicates(["place_id", "street"])
by_street = faced.groupby("street").agg(
    built_cells=("place_id", "size"), built_m2=("built_m2", "sum"), cell_m2=("cell_m2", "sum")
)
by_street["coverage"] = by_street["built_m2"] / by_street["cell_m2"]
print(by_street.sort_values("built_cells", ascending=False).head(10))

# One GIS layer per node and link type
cells.reset_index().to_file("urban_form.gpkg", layer="cells")
streets.reset_index().to_file("urban_form.gpkg", layer="streets")
for (_, relation, _), links in edges.items():
    links.rename_axis(["source_id", "target_id"]).reset_index().to_file(
        "urban_form.gpkg", layer=relation
    )
```

- Blocks must be enclosed, so include minor roads and lanes, and avoid a drivable-only layer. Pavements drawn as separate lines do the opposite: they cut buildings off from their street, and most links then go to unnamed footways. Give such lines no boundary, and keep pedestrian streets that buildings really face.
- Clean footprints first. Remove canopies, footprints nested inside others, and overlaps, which can remove whole blocks. Then compare the number of buildings before and after, and read the log messages about dropped enclosures.
- `faced_to` includes cells that touch a street only at a corner, or whose building stands far behind. When "facing" means a frontage, also require a minimum shared length or a maximum distance from the building to the street.
- A building cut by a street has a cell on each side, and only one carries its attributes. Measure footprints by overlay, as above, before calling a cell open space.
- Cells at the edge of the data have no real outer limit. Pass `center_point` and `distance` to analyse a core area while the surroundings still shape the cells, or leave the edge cells out of averages.

## Several study radii

```python
centre = gpd.GeoSeries([buildings.union_all().centroid], crs=buildings.crs)
by_radius = c2g.morphological_graphs(
    buildings, roads, center_point=centre, distances=[150, 300], primary_barrier_col=None
)
for radius, (radius_nodes, _) in by_radius.items():
    print(radius, len(radius_nodes["place"]), "cells")
```

`distances` are network distances from the centre. The tessellation is computed once and shared, so this is faster than repeated calls.

## From Overture Maps

<!-- requires-network -->
```python
raw = c2g.load_overture_data(
    area=[-2.995, 53.400, -2.975, 53.412],  # min lon, min lat, max lon, max lat
    types=["building", "segment", "connector"],
    save_to_file=False,
)
segments = c2g.process_overture_segments(
    raw["segment"].to_crs(27700),
    connectors_gdf=raw["connector"].to_crs(27700),
    get_barriers=True,  # adds "barrier_geometry", which leaves out tunnels and similar parts
)
nodes, edges = c2g.morphological_graph(
    raw["building"].to_crs(27700), segments, primary_barrier_col="barrier_geometry"
)
```

Leave `travel_mode` unset here. Filtering to cars removes the paths that enclose blocks. See `data.md` for the other types and for routing.

## One relation at a time

Use these when cells, plots, or parcels already exist, or when only one of the three relations is needed. They expect the ID columns `place_id` and `movement_id`.

```python
cells = c2g.create_tessellation(buildings.geometry, primary_barriers=roads.geometry)
cells = cells.rename(columns={"tess_id": "place_id"})  # or parcels with a place_id column
lines = roads.assign(movement_id=roads["street_id"])

_, touching = c2g.place_to_place_graph(cells, group_col="enclosure_index")  # within a block
_, facing = c2g.place_to_movement_graph(cells, lines)
_, meeting = c2g.movement_to_movement_graph(lines)
print(len(touching), len(facing), len(meeting))
```

`create_tessellation` without barriers gives one cell per building with no regard to streets.
