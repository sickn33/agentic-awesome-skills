# Utils: Routing, Catchments, Conversion, and Maps

Read this to analyse a graph that has been built: distance and time to facilities, catchments, origin-destination costs, centrality, closures, conversion to NetworkX and rustworkx, graph selection, and maps.

- [Functions](#functions)
- [Routable graph used below](#routable-graph-used-below)
- [Distance or time to the nearest facilities](#distance-or-time-to-the-nearest-facilities)
- [Cost matrix](#cost-matrix)
- [Catchments (isochrones)](#catchments-isochrones)
- [NetworkX and back](#networkx-and-back)
- [Centrality and important corridors](#centrality-and-important-corridors)
- [rustworkx for large graphs](#rustworkx-for-large-graphs)
- [A NetworkX graph made elsewhere](#a-networkx-graph-made-elsewhere)
- [Closures and other before-and-after comparisons](#closures-and-other-before-and-after-comparisons)
- [Select or clean part of a graph](#select-or-clean-part-of-a-graph)
- [Streets as nodes (dual graph)](#streets-as-nodes-dual-graph)
- [Maps](#maps)
- [Checks before reporting](#checks-before-reporting)

Examples run in order and read `roads.gpkg` (LineStrings with `street_id`, `name`, `oneway`, `speed_kph`, and `is_bridge`), `homes.gpkg` (points or polygons), `facilities.gpkg` (points with `category`), and `zones.gpkg` (polygons with `zone_id`).

## Functions

| Function | Key Parameters | Returns | Notes |
| :--- | :--- | :--- | :--- |
| `network_costs` | `origins`, `destinations=None`, `graph=None`, `*, weight=None`, `directed=None`, `threshold=None`, `k=None`, `connect_to="node"`, `max_connection_distance=inf`, `connect_node_types=None`, `include_connection_distance=False` | `pd.DataFrame` | Columns `origin`, `destination`, `cost`, and optionally `connection_distance`, which `cost` excludes. Unreachable pairs are absent. Origins and destinations must be points in the CRS of the graph. Without `weight`, cost is length. GeoDataFrame graphs are undirected unless `directed=True`. |
| `network_cost_matrix` | Same parameters as `network_costs` (without `include_connection_distance`) | `scipy.sparse.csr_matrix` | Sparse OD matrix aligned to input row/column positions, keeping explicit stored zeros for reachable zero-cost pairs. |
| `create_isochrone` | `graph=None`, `nodes=None`, `edges=None`, `center_point=None`, `threshold=None`, `edge_attr=None`, `cut_edge_types=None`, `method="concave_hull_knn"`, `**kwargs` | `GeoDataFrame` | Area reachable from `center_point`. `nodes` and `edges` are treated as undirected, so pass a directed `graph` for one-way streets. `edge_attr` falls back to length when the name is wrong. A list of thresholds returns one row each. `method="buffer"` accepts `buffer_distance=100` (in CRS units) and `fill_holes=True`. `cut_edge_types` retains edges for reachability while omitting them from polygon geometry. |
| `gdf_to_nx` | `nodes=None`, `edges=None`, `keep_geom=True`, `multigraph=False`, `directed=False` | `nx.Graph` / `DiGraph` / `MultiGraph` / `MultiDiGraph` | Nodes become integers with the original ID in `_original_index`. Use `multigraph=True` to keep parallel edges. |
| `nx_to_gdf` | `G`, `nodes=True`, `edges=True`, `set_missing_pos_from=("x", "y")` | `GeoDataFrame` or `(nodes, edges)` | Restores homogeneous or heterogeneous GeoDataFrames from NetworkX graphs (including spatial graphs storing `x`/`y` node coordinates). |
| `nx_to_rx` / `rx_to_nx` | `graph` | `rustworkx.PyGraph \| PyDiGraph` / `nx.Graph` | Conversion to and from rustworkx. Its betweenness function ignores edge weights. |
| `dual_graph` | `graph`, `edge_id_col=None`, `keep_original_geom=False`, `source_col=None`, `target_col=None`, `as_nx=False` | `(dual_nodes, dual_edges)` or `nx.Graph` | Edges become nodes at their midpoints, and shared junctions become edges. Use an undirected graph. |
| `create_tessellation` | `geometry`, `primary_barriers=None`, `shrink=0.4`, `segment=0.5`, `threshold=0.05`, `n_jobs=-1`, `limit=None` | `GeoDataFrame` | Generates morphological tessellation cells with optional barrier constraints. |
| `clip_graph` | `graph`, `area`, `keep_outer_neighbors=False`, `as_nx=False` | Graph | Clips nodes and edges to a study area polygon. |
| `filter_graph_by_distance` | `graph`, `center_point`, `threshold`, `edge_attr="length"`, `node_id_col=None` | Graph | Extracts the subgraph reachable within `threshold` from `center_point`. |
| `remove_isolated_components` | `graph`, `as_nx=False`, `*, directed=None`, `connectivity="weak"` | Graph | Keeps the largest weakly or strongly (`connectivity="strong"`) connected component. |
| `canonicalize_edges` | `edges`, `duplicates="first"` | `GeoDataFrame` | Deduplicates undirected edges to one deterministic row per unordered pair. |
| `symmetrize_edges` | `edges` | `GeoDataFrame` | Appends reverse rows for every edge in an edge GeoDataFrame. |
| `plot_graph` | `graph=None`, `nodes=None`, `edges=None`, `ax=None`, `bgcolor="#000000"`, `figsize=(12, 12)`, `subplots=True`, `...` | `Axes \| ndarray \| None` | Static map with styles per layer. Needs `matplotlib`, which is installed separately. |
| `validate_gdf` / `validate_nx` | `nodes_gdf, edges_gdf` / `graph` | `(nodes, edges, is_hetero)` / `None` | Raises when IDs, types, CRS, or geometry are inconsistent. |

## Routable graph used below

```python
import geopandas as gpd
import city2graph as c2g

crs = 27700
roads = gpd.read_file("roads.gpkg").to_crs(crs).explode(ignore_index=True)

walk_nodes, walk_edges = c2g.segments_to_graph(roads, directed=False)
# Keep disconnected components for local access estimates.
walk_edges["walk_sec"] = walk_edges.length / 1.25  # 4.5 km/h

drive_nodes, drive_edges = c2g.segments_to_graph(roads, directed=True, oneway_col="oneway")
speed = drive_edges["speed_kph"].fillna(30)
if not speed.between(0, float("inf"), inclusive="neither").all():
    raise ValueError("Check speed units and nonpositive values")
drive_edges["drive_sec"] = drive_edges.length / (speed / 3.6)
drive_nodes, drive_edges = c2g.remove_isolated_components(
    (drive_nodes, drive_edges), directed=True, connectivity="strong"
)
```

See `morphology.md` for cleaning road data and choosing the direction, and `data.md` for Overture Maps. The same functions accept any graph with costs, including the multi-layer graph in `transportation.md`.

## Distance or time to the nearest facilities

```python
homes = gpd.read_file("homes.gpkg").to_crs(crs)
facilities = gpd.read_file("facilities.gpkg").to_crs(crs)
restaurants = facilities[facilities["category"] == "restaurant"]

home_points = homes.set_geometry(homes.representative_point())  # polygons are rejected
costs = c2g.network_costs(
    home_points,
    restaurants,
    graph=(walk_nodes, walk_edges),
    directed=False,
    k=None,  # small example, rank by total distance below
    connect_to="edge",  # join the closest point on a street, not the closest junction
    include_connection_distance=True,
)  # one row per pair: origin, destination, cost, connection_distance

costs["total_m"] = costs["cost"] + costs["connection_distance"]
costs = costs.sort_values("total_m").groupby("origin").head(3)
homes["mean_distance_m"] = costs.groupby("origin")["total_m"].mean()
homes["restaurants_found"] = costs.groupby("origin").size().reindex(homes.index, fill_value=0)
homes.to_file("homes_scored.gpkg")
print(homes["mean_distance_m"].describe(), homes["mean_distance_m"].isna().sum(), "homes missing")
```

- `origin` and `destination` hold the index values of the two tables, so results join back by index.
- Unreachable pairs and pairs beyond `threshold` are **absent**. Use `reindex` to find homes without a result, and report them separately from near homes.
- `cost` covers movement on the network. The straight distances from both places to the street are added up in `connection_distance`, and `k` ranks by `cost` alone. For exact nearest totals include all reachable destinations before ranking. Batch origins to bound memory and report origins with fewer than three matches. A fixed preliminary k can miss the nearest total.
- Without `weight`, cost is length. With `weight="walk_sec"` it is seconds, and the connection distance must be divided by the speed before adding it.
- Facilities in the same building or entered twice count separately. Remove duplicates when variety matters.

Summarise by area with a spatial join:

```python
zones = gpd.read_file("zones.gpkg").to_crs(crs).set_index("zone_id")
in_zone = homes.set_geometry(homes.representative_point()).sjoin(zones, predicate="within")
zones["mean_distance_m"] = in_zone.groupby("zone_id")["mean_distance_m"].mean()
zones["homes"] = in_zone.groupby("zone_id").size()
zones["underserved"] = zones["mean_distance_m"].astype("Float64") > 400  # state why this limit was chosen
```

If no zones exist, use street blocks. Leave out footpaths and service lanes, which cut blocks into slivers:

```python
import shapely

lines = shapely.node(roads.union_all())  # splits lines where they cross
blocks = gpd.GeoDataFrame(geometry=list(shapely.polygonize([lines]).geoms), crs=crs)
# The nearest block also takes homes at the edge, which lie in no closed block
nearest = homes.set_geometry(home_points.geometry).sjoin_nearest(blocks, distance_col="outside_m")
nearest = nearest[~nearest.index.duplicated()]
blocks["mean_distance_m"] = nearest.groupby("index_right")["mean_distance_m"].mean()
blocks["homes"] = nearest.groupby("index_right").size()
```

## Cost matrix

```python
matrix = c2g.network_cost_matrix(
    home_points, facilities, graph=(walk_nodes, walk_edges), weight="walk_sec", threshold=300
)  # sparse, homes in rows and facilities in columns, both in input order
reachable = matrix.getnnz(axis=1)  # within 5 minutes on the network, excluding access links
```

A stored zero is a real cost of zero, and a missing entry means unreachable. Converting to a dense array turns both into zero.

## Catchments (isochrones)

```python
clinics = facilities[facilities["category"] == "clinic"]

# Walking: GeoDataFrames are enough because direction does not matter
walk_area = c2g.create_isochrone(
    nodes=walk_nodes,
    edges=walk_edges,
    center_point=clinics.geometry,  # several origins give one merged area
    threshold=[120, 240],
    edge_attr="walk_sec",
    method="buffer",
    buffer_distance=25,  # width of the strip around reached streets, in metres
    fill_holes=True,
)

# Driving: pass a directed graph, otherwise one-way streets are ignored
drive_graph = c2g.gdf_to_nx(drive_nodes, drive_edges, directed=True, multigraph=True)
drive_area = c2g.create_isochrone(
    graph=drive_graph,
    center_point=clinics.geometry.iloc[0],
    threshold=[30, 60],
    edge_attr="drive_sec",
    method="buffer",
    buffer_distance=25,
)
walk_area.to_file("catchments.gpkg", layer="walk")  # columns threshold and geometry
```

- Give `edge_attr` exactly as it is spelt in the edge table. A wrong name is not reported, and length is used in its place.
- A directed graph gives the area reachable **from** the centre. For the area from which the centre can be reached, such as ambulance or customer catchments, pass `drive_graph.reverse()`.
- The centre snaps to the closest junction at any distance. Check that it lies in the network.
- `method="buffer"` follows the streets. Hull methods draw a smooth outline that can cover unreached places. Compare areas only when they were made with the same method.
- `fill_holes=True` also covers lakes and rivers. Clip with a land polygon if that matters.
- The default method `"concave_hull_knn"` is slow above some ten thousand reached junctions. Use `"buffer"` or `"concave_hull_alpha"`.

## NetworkX and back

Any NetworkX algorithm can be applied, and its result mapped.

```python
import networkx as nx

graph = c2g.gdf_to_nx(walk_nodes, walk_edges, multigraph=True)  # keeps parallel streets
nx.set_node_attributes(graph, nx.closeness_centrality(graph, distance="walk_sec"), "closeness")
c2g.validate_nx(graph)  # raises if CRS or positions were lost by the analysis
scored_nodes, scored_edges = c2g.nx_to_gdf(graph)  # IDs, geometry, and CRS are restored
```

NetworkX nodes are consecutive integers. The original ID is in the `_original_index` node attribute, and `nx_to_gdf` restores it. Join results by index, because row order can change.

To reverse the direction of an edge table, swap the index levels **and** rename them, as in `edges.swaplevel().rename_axis(["source", "target"])`. Levels named `from_node_id`/`to_node_id`, `source_id`/`target_id`, `u`/`v`, or `source`/`target` are read by name before position.

## Centrality and important corridors

```python
import pandas as pd

# Share of fastest routes that use each street. On large networks add k=500, seed=0
scores = nx.edge_betweenness_centrality(drive_graph, weight="drive_sec")
junction_of = nx.get_node_attributes(drive_graph, "_original_index")
betweenness = pd.Series(
    {(junction_of[u], junction_of[v], key): score for (u, v, key), score in scores.items()}
)
drive_edges["betweenness"] = betweenness.reindex(drive_edges.index)

# A road is stored as many pieces and two directions, so rank whole corridors by name
corridors = (
    drive_edges.assign(length_m=drive_edges.length)
    .groupby("name")
    .agg(highest=("betweenness", "max"), length_m=("length_m", "sum"))
    .sort_values("highest", ascending=False)
)
print(corridors.head(10))
```

- Streets without a name or number need another key, such as the road class and a connected group.
- On about 100,000 junctions and 250,000 edges, each sampled origin takes roughly a second. `network_costs` is far faster, so to rank closures, close the candidates one by one and compare access.
- `k` samples origins. Use a fixed `seed`, and check that a second seed gives the same leading corridors.
- Betweenness assumes equal travel between all junctions. It shows structural importance. Traffic volumes are a separate measure.
- Streets at the edge of the data score too low. Include a margin and rank only the study area.
- Edges of a graph built with `multigraph=True` have three-part keys `(u, v, key)`.
- The backend rustworkx is faster but ignores weights in betweenness. See [rustworkx for large graphs](#rustworkx-for-large-graphs).

## rustworkx for large graphs

```python
import rustworkx as rx

large = c2g.nx_to_rx(graph)
scores = rx.betweenness_centrality(large)  # counts hops and ignores edge weights
for index, score in scores.items():
    large[index]["hop_betweenness"] = score
hop_nodes, _ = c2g.nx_to_gdf(c2g.rx_to_nx(large))
```

Betweenness in rustworkx has no weight argument, so it ranks by number of segments. For time or distance, use NetworkX with `weight=` and, on large graphs, sample origins with `k=` and `seed=`.

## A NetworkX graph made elsewhere

Any NetworkX graph with coordinates can be returned to GIS, for example one read with `nx.read_graphml("network.graphml")`. A `MultiGraph` keeps every parallel edge.

```python
external = nx.MultiGraph(crs="EPSG:27700")  # or external.graph["crs"] = "EPSG:27700"
for name, easting, northing in [("a", 0, 0), ("b", 300, 0), ("c", 300, 400), ("d", 600, 0)]:
    external.add_node(name, easting=334000 + easting, northing=390000 + northing)
external.add_edge("a", "b", key="old main", diameter_mm=150)
external.add_edge("a", "b", key="new main", diameter_mm=300)
external.add_edges_from([("b", "c"), ("c", "a"), ("b", "d")], diameter_mm=200)

# Name the coordinate attributes. With wrong names the geometry is empty and nothing fails
ext_nodes, ext_edges = c2g.nx_to_gdf(external, set_missing_pos_from=("easting", "northing"))
assert ext_nodes.geometry.notna().all() and len(ext_edges) == external.number_of_edges()
ext_edges = ext_edges.rename_axis(["source", "target", "key"])  # without "key" for nx.Graph

ext_edges["length_m"] = ext_edges.length
for (u, v, key), length in ext_edges["length_m"].items():
    external.edges[u, v, key]["length_m"] = length
ext_nodes["betweenness"] = pd.Series(nx.betweenness_centrality(external, weight="length_m"))
ext_nodes["splits_network"] = ext_nodes.index.isin(list(nx.articulation_points(external)))

ext_nodes.rename_axis("node_id").reset_index().to_file("external_network.gpkg", layer="nodes")
ext_edges.reset_index().to_file("external_network.gpkg", layer="edges")
```

- The graph keeps its own node names here, so scores join by index directly.
- Edges without geometry become straight lines, and parallel ones lie on top of each other. Say so, or a user of the map will think that one is missing.
- Centrality shows where shortest routes meet. For "what if this node fails", remove each node in turn, count what is cut off, and compare the remaining paths. A central node can be replaceable, and a minor one can be the only link.
- Choose the weight by what the network carries. Length suits travel, while pipes, cables, and rivers need capacity or resistance.

## Closures and other before-and-after comparisons

Change the edge table, route again with identical settings, and compare.

```python
bridge = drive_edges["is_bridge"].astype(bool)
closed_id = drive_edges.loc[bridge, "betweenness"].groupby(drive_edges["street_id"]).max().idxmax()
open_edges = drive_edges[drive_edges["street_id"] != closed_id]  # removes both directions


def nearest_clinic(edges):
    result = c2g.network_costs(
        home_points,
        clinics,
        graph=(drive_nodes, edges),
        weight="drive_sec",
        directed=True,
        k=1,
    )
    return result.set_index("origin")["cost"].reindex(homes.index)


before, after = nearest_clinic(drive_edges), nearest_clinic(open_edges)
homes["increase_sec"] = after - before
homes["cut_off"] = before.notna() & after.isna()  # no route left, so no finite increase
impact = homes.set_geometry(home_points.geometry).sjoin(zones[["geometry"]], predicate="within")
print(impact.groupby("zone_id")["increase_sec"].agg(["mean", "max", "size"]))
```

- For Overture roads, find bridges with `flagged` in `data.md`.
- The street with the highest betweenness often has no effect on access to one kind of facility, because few of those trips use it. Report that result, then close the other candidates one at a time and rank them by the increase.
- Remove motorways, bridges, and tunnels from the junctions that homes and facilities may join, or they enter the network in places with no access. For a large site such as a hospital, use several entrances or points along its edge and keep the shortest time.
- Close every piece of the structure, including a parallel carriageway. List the closed pieces and check them on a map.
- Keep snapping the same in both runs. With `connect_to="edge"`, an origin beside the closed street joins another one afterwards, which mixes two effects. The default `connect_to="node"` avoids this.
- Do not remove isolated components again after the closure. That would hide the places that are cut off.
- The same pattern serves new links (add rows to `roads` and rebuild), speed changes (edit the cost column), and opening or closing a facility (edit the destinations).
- The result shows rerouting without congestion.

## Select or clean part of a graph

```python
zones = gpd.read_file("zones.gpkg").to_crs(crs).set_index("zone_id")
inside = c2g.clip_graph((walk_nodes, walk_edges), zones.geometry.iloc[0])
with_links_out = c2g.clip_graph(
    (walk_nodes, walk_edges), zones.geometry.iloc[0], keep_outer_neighbors=True
)

walk_edges["length"] = walk_edges.length  # needed by the next call
nearby = c2g.filter_graph_by_distance(walk_edges, walk_nodes.geometry.iloc[0], threshold=250)

both_ways = c2g.symmetrize_edges(walk_edges)  # (a, b) and (b, a)
one_each = c2g.canonicalize_edges(both_ways)  # back to one row per pair
```

- `filter_graph_by_distance` returns everything, without an error, when the column named in `edge_attr` (default `"length"`) is missing.
- `clip_graph` keeps edges that lie fully inside unless `keep_outer_neighbors=True`.
- `remove_isolated_components` keeps the largest connected part. Use `connectivity="strong"` for one-way networks.

## Streets as nodes (dual graph)

```python
junctions, street_edges = c2g.segments_to_graph(roads, directed=False)
dual_nodes, dual_edges = c2g.dual_graph((junctions, street_edges), edge_id_col="street_id")

dual = c2g.gdf_to_nx(dual_nodes, dual_edges)
street_of = nx.get_node_attributes(dual, "_original_index")
degree = {street_of[n]: d for n, d in dual.degree()}
roads["connected_streets"] = roads["street_id"].map(degree)
roads.to_file("street_connectivity.gpkg")
```

Dual nodes are points at segment midpoints. Join results back to the street lines by ID, as above, to draw them as streets. Build the dual from an undirected graph, otherwise each two-way street appears twice.

## Maps

`matplotlib` is needed for static maps and `folium mapclassify` for `.explore()`. Use approved dependencies only. Online tiles can disclose the map extent.

```python
import matplotlib.pyplot as plt

fig, ax = plt.subplots(figsize=(8, 8))
walk_edges.plot(ax=ax, color="0.8", linewidth=0.6)
homes.plot(ax=ax, column="mean_distance_m", legend=True, cmap="viridis_r")
restaurants.plot(ax=ax, color="black", markersize=12)
ax.set_title("Mean estimated walk to up to 3 nearest reachable restaurants (m)")
ax.set_axis_off()
fig.savefig("access_map.png", dpi=200, bbox_inches="tight")
```

`plot_graph` draws a whole graph in one call, with one panel per relation when there are several layers:

```python
ax = c2g.plot_graph(nodes=walk_nodes, edges=walk_edges, bgcolor="white", edge_color="0.5")
ax.figure.savefig("street_graph.png", dpi=200)
```

## Checks before reporting

1. The connected share of street length is high, and the number of origins without a result is stated.
2. Compare travel length including access links with straight-line distance between the same endpoints. Places where the ratio is far above their surroundings often reveal missing connections or wrong one-way streets.
3. The speeds, limits, and filled values are stated.
4. Places near the edge of the data are checked with a wider extract or marked as uncertain.
