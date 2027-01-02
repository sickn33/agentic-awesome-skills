---
name: city2graph
description: "Build, combine, and analyse urban and spatial networks in Python with City2Graph: streets, morphology, GTFS/OSM transit, OD flows, proximity, and PyG."
category: geospatial
risk: critical
source: community
source_type: community
source_repo: c2g-dev/city2graph
author: Yuta Sato
license: BSD-3-Clause
license_source: https://github.com/c2g-dev/city2graph/blob/981f328a2cf891fa7f3b0f31b1dfdb0dbbc5df0d/LICENSE
date_added: "2026-12-06"
tags: [geospatial, urban-analytics, graph-neural-networks, gtfs, overture-maps, python]
---

# City2Graph

City2Graph (`import city2graph as c2g`) turns geospatial and tabular data into graphs stored as ordinary GeoDataFrames, so that every result can be filtered, joined, mapped, and exported. One set of functions covers streets, buildings, public transport, zones, points, and flows, and the layers can be joined into one graph.

## When to Use

Use it when the question depends on how places are **connected**: along streets, by public transport, by shared borders, by closeness, or by movement of people and goods.

Choose another approach for:

- Map layers, overlays, and joins with no network: GeoPandas alone is enough.
- Turn-by-turn directions, live traffic, or the exact itinerary for one departure time. City2Graph uses average travel times and frequencies.
- Raster data and satellite imagery.
- Social, citation, or other graphs without coordinates: use NetworkX or PyTorch Geometric directly.

## Install

Use a trusted, isolated environment and the project lock. Only install packages if authorized. The examples below target the [1.2.1 release](https://github.com/c2g-dev/city2graph/tree/c5ea945ff34dccf0f28c278bda98c8d55d62a5f9) and the CPU extra is optional.

```bash
python -m pip install city2graph==1.2.1  # core: GeoPandas, NetworkX, rustworkx, DuckDB
python -m pip install matplotlib              # static maps
python -m pip install "city2graph[cpu]==1.2.1"       # optional: PyTorch Geometric conversion
```

The upstream examples target City2Graph 1.2.1. Check with `python -c "import city2graph; print(city2graph.__version__)"`, and use `help(c2g.<function>)` if another version behaves differently.

## Find the right function

City2Graph has eight modules, and each has one reference file. All functions are called as `c2g.<function>`. Start from the data, choose the relation, then choose the analysis or output. Any row of one table can be combined with any row of the next.

### 1. Data at hand

| Starting point | Load | Before building a graph | Read |
| :--- | :--- | :--- | :--- |
| Roads, buildings, parcels, zones, or facilities in any GIS file or table | `gpd.read_file(...)` | `.to_crs(<projected CRS>)`, and `.explode(ignore_index=True)` for roads | [data](references/data.md) |
| **Overture Maps**, open data worldwide: roads, buildings, places, land use, water, administrative areas | `load_overture_data(area=..., types=[...])` | `process_overture_segments(...)` for roads | [data](references/data.md) |
| GTFS feed | `load_gtfs("feed.zip")` | Choose one date and a time window | [transportation](references/transportation.md) |
| Public transport without a feed, from OpenStreetMap | `load_osm_transport(place_name=..., modes=[...])` | Read the assumptions in `get_gtfs_summary(con)` | [transportation](references/transportation.md) |
| Planned routes in tables | `create_gtfs({...}, headway_secs=...)` | Give stops in running order | [transportation](references/transportation.md) |
| Shared bikes or scooters | `load_gbfs("folder/")` | Build points from the station table | [transportation](references/transportation.md) |
| Origin-destination table or matrix | `pd.read_csv(...)` | Matching zone polygons or points | [mobility](references/mobility.md) |
| A spatial NetworkX graph | `nx_to_gdf(graph)` | Confirm the CRS | [utils](references/utils.md) |

Sources can be mixed, for example local facilities on Overture streets with an agency GTFS feed. Reproject everything to the same CRS first.

### 2. Relation to represent

| Relation | Function | Read |
| :--- | :--- | :--- |
| Streets that meet at junctions | `segments_to_graph` | [morphology](references/morphology.md) |
| Buildings, the space around them, and streets | `morphological_graph`, `morphological_graphs` for several radii | [morphology](references/morphology.md) |
| Streets as nodes | `dual_graph` | [utils](references/utils.md) |
| Stops linked by services | `travel_summary_graph` | [transportation](references/transportation.md) |
| Movement between places | `od_matrix_to_graph` | [mobility](references/mobility.md) |
| Zones or parcels that share a border | `contiguity_graph` | [proximity](references/proximity.md) |
| Points near each other, by straight line or along streets | `knn_graph`, `fixed_radius_graph`, `delaunay_graph`, `gabriel_graph`, `relative_neighborhood_graph`, `euclidean_minimum_spanning_tree`, `waxman_graph` | [proximity](references/proximity.md) |
| Features of different layers near each other | `bridge_nodes` | [proximity](references/proximity.md) |
| Points inside polygons | `group_nodes` | [proximity](references/proximity.md) |
| Indirect links through other layers | `add_metapaths`, `add_metapaths_by_weight` | [metapath](references/metapath.md) |

### 3. Analysis or output

| Question or target | Function | Read |
| :--- | :--- | :--- |
| How far, or how long, to the nearest facilities? | `network_costs` (table), `network_cost_matrix` (sparse) | [utils](references/utils.md) |
| What can be reached within a distance or time? | `create_isochrone` | [utils](references/utils.md) |
| The same by walking and public transport | Layers joined with `bridge_nodes`, then the two rows above | [transportation](references/transportation.md) |
| Which streets, stops, or zones matter most? | `gdf_to_nx`, a NetworkX measure, then `nx_to_gdf` | [utils](references/utils.md) |
| What changes after a closure, a new line, or a new facility? | Edit the rows, run the same analysis again, compare | [utils](references/utils.md), [transportation](references/transportation.md) |
| Which part of the network is connected or nearby? | `remove_isolated_components`, `clip_graph`, `filter_graph_by_distance` | [utils](references/utils.md) |
| GIS file or map | `edges.reset_index().to_file(...)`, `.plot()`, `plot_graph` | [utils](references/utils.md) |
| NetworkX or rustworkx | `gdf_to_nx`, `nx_to_rx`, and the reverse functions | [utils](references/utils.md) |
| PyTorch Geometric | `gdf_to_pyg`, `pyg_to_gdf` | [graph](references/graph.md) |

Each reference lists every function of its module with parameters, defaults, and return values, followed by worked examples. Open only the ones that the task needs.

## The shared data model

- **One layer:** `(nodes, edges)`. Node IDs are in `nodes.index`. Edge endpoints are in the first two levels of `edges.index`, `(source, target)` or `(source, target, key)`.
- **Several layers:** `({"building": gdf, "street": gdf}, {("building", "faces", "street"): gdf})`. Keys of the edge dictionary are `(source type, relation, target type)`.
- Functions that analyse or convert graphs accept both forms. Extra columns stay attached. `c2g.validate_gdf(nodes, edges)` checks a graph assembled by hand.
- Distances, radii, and buffers are in CRS units. Use a projected CRS in metres.
- Costs go in an edge column, for example `edges["walk_sec"] = edges.length / 1.25`, and are passed by name.

## Examples

Use a fresh private output directory and synthetic fixtures. Adjust paths, column names and the CRS to fit the study area. The last example requires approved network access.

### Access to facilities and catchments from local files

```python
import geopandas as gpd
import city2graph as c2g

crs = 27700  # projected CRS in metres for the study area
roads = gpd.read_file("roads.gpkg").to_crs(crs).explode(ignore_index=True)
homes = gpd.read_file("homes.gpkg").to_crs(crs)
facilities = gpd.read_file("facilities.gpkg").to_crs(crs)

# Walking: streets work in both directions
nodes, edges = c2g.segments_to_graph(roads, directed=False)
# Retain separate components so a small disconnected neighbourhood keeps its own streets.
edges["walk_sec"] = edges.length / 1.25

# Driving uses one-way streets instead:
#   c2g.segments_to_graph(roads, directed=True, oneway_col="oneway")

home_points = homes.set_geometry(homes.representative_point())
costs = c2g.network_costs(
    home_points,
    facilities,
    graph=(nodes, edges),
    weight="walk_sec",
    k=None,  # small sample only, include every reachable pair before ranking
    connect_to="edge",
    include_connection_distance=True,  # metres between the places and the street
)  # origin, destination, cost, connection_distance; unreachable pairs are absent
costs["total_sec"] = costs["cost"] + costs["connection_distance"] / 1.25
nearest = costs.sort_values("total_sec").groupby("origin").head(3)
homes["facilities_found"] = nearest.groupby("origin").size().reindex(homes.index, fill_value=0)
homes["mean_walk_min"] = nearest.groupby("origin")["total_sec"].mean() / 60

reach = c2g.create_isochrone(
    nodes=nodes,
    edges=edges,
    center_point=facilities.geometry,
    threshold=[120, 300],
    edge_attr="walk_sec",
    method="buffer",
    buffer_distance=25,
)
homes.to_file("access.gpkg", layer="homes")
reach.to_file("access.gpkg", layer="catchments")
```

### Several layers in one graph

```python
import geopandas as gpd
import city2graph as c2g

buildings = gpd.read_file("buildings.gpkg").to_crs(27700)
roads = gpd.read_file("roads.gpkg").to_crs(27700).explode(ignore_index=True)
facilities = gpd.read_file("facilities.gpkg").to_crs(27700)

# Cells around buildings ("place"), streets ("movement"), and how they touch
nodes, edges = c2g.morphological_graph(buildings, roads, primary_barrier_col=None)

# Add another layer: the cell in which each facility stands
nodes["facility"] = facilities
cells = nodes["place"].set_geometry("tessellation_geometry")  # node geometry is a centre point
_, inside = c2g.group_nodes(cells, facilities)
edges[("place", "contains", "facility")] = inside[("polygon", "covers", "point")]
print({relation: len(table) for relation, table in edges.items()})
```

### Analyse in NetworkX and return to GIS

```python
import geopandas as gpd
import networkx as nx
import pandas as pd
import city2graph as c2g

zones = gpd.read_file("zones.gpkg").to_crs(27700)
trips = pd.read_csv("od.csv")
nodes, edges = c2g.od_matrix_to_graph(
    trips,
    zones,
    zone_id_col="zone_id",
    source_col="origin",
    target_col="destination",
    weight_cols=["flow"],
)  # flows within a zone are left out unless include_self_loops=True

graph = c2g.gdf_to_nx(nodes, edges, directed=True)
nx.set_node_attributes(graph, nx.pagerank(graph, weight="flow"), "pagerank")
ranked, _ = c2g.nx_to_gdf(graph)  # original IDs and geometry are restored
ranked.drop(columns="zone_id", errors="ignore").to_file("hubs.gpkg")
```

For PyTorch Geometric, `data = c2g.gdf_to_pyg(nodes, edges, node_feature_cols=[...])` keeps IDs, geometry, and CRS for the way back with `c2g.pyg_to_gdf(data)`.

### Open data only

<!-- requires-network -->
```python
import city2graph as c2g

# Streets from Overture Maps
raw = c2g.load_overture_data(
    place_name="Liverpool, UK", types=["segment", "connector"], save_to_file=False
)
streets = c2g.process_overture_segments(
    raw["segment"].to_crs(27700),
    connectors_gdf=raw["connector"].to_crs(27700),
    travel_mode="car",
    get_speed=True,
    get_barriers=False,
)
nodes, edges = c2g.segments_to_graph(streets, directed=True, oneway_col="oneway")

# Public transport generated from OpenStreetMap, with no GTFS feed
con = c2g.load_osm_transport(place_name="Liverpool, UK", modes=["train"])
print(c2g.get_gtfs_summary(con)["assumptions"])  # headway, speed, and hours are modelled
stops, rides = c2g.travel_summary_graph(con, directed=True)
```

## Check before reporting results

These mistakes raise no error and give plausible numbers.

| Mistake | What happens | Do this |
| :--- | :--- | :--- |
| `segments_to_graph(roads)` or `directed=True` without `oneway_col` | Every street becomes one-way in its drawn direction | `directed=False` for walking, `oneway_col=` for driving |
| `oneway` from `process_overture_segments` taken as complete | Some motorways and trunk roads are two-way | Correct it as in [data](references/data.md) |
| `create_isochrone(nodes=, edges=)` for driving | One-way streets are ignored | Pass `graph=c2g.gdf_to_nx(nodes, edges, directed=True, multigraph=True)` |
| Misspelt `edge_attr` in `create_isochrone` | Length is used as the cost | Copy the column name from `edges.columns` |
| MultiLineString roads | Those streets disappear | `.explode(ignore_index=True)` |
| `filter_graph_by_distance` without a `length` column | Nothing is filtered | `edges["length"] = edges.length` |
| Roads that cross without being split | Junctions are missing | Compare connected street length with the total |
| Averages from `network_costs` | Unreachable origins are missing from the table | `.reindex(origins.index)` and count the gaps |
| `.area` or `.length` of nodes from `morphological_graph` | The result is 0, because node geometry is a centre point | `.set_geometry("tessellation_geometry")` or `"segment_geometry"` |
| `bridge_nodes` or `knn_graph` with lines or polygons | Distance is measured to centroids, so the closest street can be wrong | `gpd.sjoin_nearest` for the closest line or polygon |
| `gdf_to_nx` without `multigraph=True` on streets | Parallel streets collapse into one | Pass `multigraph=True` |
| `travel_time_sec` from `travel_summary_graph` as journey time | Waiting and changing lines are free | Add platforms and waits as in [transportation](references/transportation.md) |
| Text or boolean columns in `node_feature_cols` | The feature is skipped | Encode as float and check `data.x.shape` |
| A flow table taken at its name | House moves or round trips are reported as commuting | Compare inflow with outflow as in [mobility](references/mobility.md) |
| Data clipped to the study area | Values near the edge are too low or too high | Use a margin, then keep the study area |

Also state the CRS, speeds, date and time window, data source and release, and any filled values. Results from generated timetables describe a model of the network and need that label.

## Limitations

- Requires Python 3.12–3.14 and `city2graph` (optional PyTorch and PyTorch Geometric extras are required only for `gdf_to_pyg`, `pyg_to_gdf`, `nx_to_pyg`, `pyg_to_nx`, and `validate_pyg`).
- Not for raster data, satellite imagery, turn-by-turn navigation, live traffic, exact single-departure timed transit itineraries, or non-spatial graphs without coordinates.
- Public transport routing summarises average travel times and headways over a chosen time window; `load_osm_transport` models timetables from OSM routes and defaults rather than official agency schedules.

## Safety and side effects

- Use synthetic or authorized aggregated inputs. Never disclose precise home locations, individual trips, sensitive sites or small identifiable flows. Keep raw data and derived maps private. Work on disposable local copies of validated, size-bounded files. Do not overwrite existing outputs.
- Offline workflows read local GIS/CSV/GTFS/GBFS files and write user-specified output layers (e.g., GeoPackage, PNG, GTFS ZIP) inside the working directory.
- Optional open-data loaders (`load_overture_data`, `get_boundaries`, `load_osm_transport`) make read-only HTTPS requests to public Overture Maps, Nominatim, and Overpass API endpoints and can reveal the study area, requested layers and network metadata. Confirm the endpoints and geographic scope first. Respect service limits and dataset attribution terms. Never submit private addresses.

## Citation

For academic work, cite Sato, Y., Pietrostefani, E., Mahabir, R., & Arribas-Bel, D. (2026), *Computers, Environment and Urban Systems*, 130, 102492, <https://doi.org/10.1016/j.compenvurbsys.2026.102492>.
