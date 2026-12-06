# Proximity: Neighbours, Borders, and Links Between Layers

Read this when the relation is spatial closeness, shared borders, or containment: spatial weights, networks of points, parcels or zones that touch, and links that join different layers into one graph.

- [Functions](#functions)
- [Choose the relation](#choose-the-relation)
- [Zones that share a border](#zones-that-share-a-border)
- [Points linked by proximity](#points-linked-by-proximity)
- [Compare proximity graphs](#compare-proximity-graphs)
- [Link different layers](#link-different-layers)

Examples run in order and read `zones.gpkg` (polygons with a unique `zone_id`), `facilities.gpkg` (points with `name` and `category`), and `roads.gpkg` (LineStrings split at junctions).

## Functions

Every proximity and contiguity builder accepts `distance_metric` in `{"euclidean", "manhattan", "network"}` plus `network_gdf=None` and `network_weight=None` (required when `distance_metric="network"`).

| Function | Key Parameters | Returns | Notes |
| :--- | :--- | :--- | :--- |
| `knn_graph` | `gdf`, `k=5`, `distance_metric="euclidean"`, `network_gdf=None`, `network_weight=None`, `*, target_gdf=None`, `as_nx=None`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | With `target_gdf`, links go from `gdf` to `target_gdf`, and IDs become `("src", id)` and `("dst", id)`. |
| `fixed_radius_graph` | `gdf`, `radius: float`, `distance_metric="euclidean"`, `network_gdf=None`, `network_weight=None`, `*, target_gdf=None`, `as_nx=None`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | Connects pairs within `radius` (Gilbert / unit-disc graph in CRS or network weight units). |
| `delaunay_graph` | `gdf`, `distance_metric="euclidean"`, `network_gdf=None`, `network_weight=None`, `*, as_nx=None`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | Delaunay triangulation graph over points. |
| `gabriel_graph` | `gdf`, `distance_metric="euclidean"`, `network_gdf=None`, `network_weight=None`, `*, as_nx=None`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | Gabriel graph (empty-circle subgraph of Delaunay). |
| `relative_neighborhood_graph` | `gdf`, `distance_metric="euclidean"`, `network_gdf=None`, `network_weight=None`, `*, as_nx=None`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | Relative Neighbourhood Graph (RNG). |
| `euclidean_minimum_spanning_tree` | `gdf`, `distance_metric="euclidean"`, `network_gdf=None`, `network_weight=None`, `*, as_nx=None`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | Minimum spanning tree over spatial points (generalised to Manhattan or network distance). |
| `waxman_graph` | `gdf`, `beta: float`, `r0: float`, `seed=None`, `distance_metric="euclidean"`, `network_gdf=None`, `network_weight=None`, `*, as_nx=None`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | Probabilistic distance-decay graph: $P(u, v) = \beta \exp(-d(u, v) / r_0)$. |
| `contiguity_graph` | `gdf`, `contiguity="queen"`, `*, distance_metric="euclidean"`, `network_gdf=None`, `network_weight=None`, `node_geom_col=None`, `set_point_nodes=False`, `as_nx=None`, `duplicate_edges=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` | `"queen"` or `"rook"` contiguity of polygons. Row order can differ between runs when IDs are strings, so use `.sort_index()` when order matters. |
| `bridge_nodes` | `nodes_dict: dict[str, GeoDataFrame]`, `proximity_method="knn"`, `*, source_node_types=None`, `target_node_types=None`, `multigraph=False`, `as_nx=None`, `**kwargs` | `(nodes_dict, edges_dict)` or `nx.Graph` | Builds edges `(src, "is_nearby", dst)` for every ordered pair of layers, or only for the named source and target types, using `"knn"` (`k=...`) or `"fixed_radius"` (`radius=...`) with optional `distance_metric`, `network_gdf`, and `network_weight`. Edge distances are stored in `"weight"`. |
| `group_nodes` | `polygons_gdf`, `points_gdf`, `*, distance_metric="euclidean"`, `network_gdf=None`, `network_weight=None`, `predicate="covered_by"`, `node_geom_col=None`, `set_point_nodes=False`, `as_nx=None` | `(nodes_dict, edges_dict)` or `nx.Graph` | Heterogeneous containment graph linking polygon zones to points satisfying `predicate`. |

## Choose the relation

| Relation | Function | Consider |
| :--- | :--- | :--- |
| Share an edge or corner | `contiguity_graph(gdf, contiguity="rook" or "queen")` | Islands and zones split by rivers have no neighbours |
| k closest | `knn_graph(gdf, k=...)` | Every feature gets a link, however far away |
| Within a distance | `fixed_radius_graph(gdf, radius=...)` | Sparse areas may have no links |
| Natural neighbours without a parameter | `delaunay_graph`, then the sparser `gabriel_graph` and `relative_neighborhood_graph` | Long links can appear around the outer boundary |
| Minimal connected backbone | `euclidean_minimum_spanning_tree` | One link removed disconnects it |
| Random links that decay with distance | `waxman_graph(gdf, beta=..., r0=..., seed=...)` | Set `seed` |
| Polygon contains point | `group_nodes(polygons, points)` | Returns a two-layer graph |
| Closeness between different layers | `bridge_nodes({...}, proximity_method="knn" or "fixed_radius")` | Returns typed edges |

All of these accept `distance_metric="euclidean"`, `"manhattan"`, or `"network"` (passed as keyword arguments in `bridge_nodes`). Network distance also needs `network_gdf=<street edges>`, and `network_weight="travel_time_sec"` switches from length to another edge column. Distances are stored in the `weight` column. **Polygons and lines are represented by their centroids**, also in `bridge_nodes`. For the closest street or building edge, use `points.sjoin_nearest(streets, distance_col="distance_m")`, or split streets at junctions and link to the junctions.

## Zones that share a border

```python
import geopandas as gpd
import networkx as nx
import city2graph as c2g

zones = gpd.read_file("zones.gpkg").to_crs(27700).set_index("zone_id")

nodes, edges = c2g.contiguity_graph(zones, contiguity="queen")
edges = edges.sort_index()  # row order can differ between runs when IDs are strings

# Zones without neighbours stay in the node table and break many spatial models
linked = edges.index.get_level_values(0).union(edges.index.get_level_values(1))
print("zones without neighbours:", nodes.index.difference(linked).tolist())

# Binary spatial weights matrix in zone order (row-standardise it if the model needs that)
graph = c2g.gdf_to_nx(nodes, edges)
weights = nx.to_scipy_sparse_array(graph, weight=None, format="csr")
```

Each undirected pair appears once. Pass `duplicate_edges=True` or call `c2g.symmetrize_edges(edges)` when a method expects both `(a, b)` and `(b, a)`.

## Points linked by proximity

```python
facilities = gpd.read_file("facilities.gpkg").to_crs(27700)

# Straight-line neighbours
_, near = c2g.knn_graph(facilities, k=3)

# Neighbours by street distance: build street edges first
roads = gpd.read_file("roads.gpkg").to_crs(27700).explode(ignore_index=True)
_, street_edges = c2g.segments_to_graph(roads, directed=False)
_, near_by_street = c2g.knn_graph(
    facilities, k=3, distance_metric="network", network_gdf=street_edges
)

near_by_street.reset_index().to_file("facility_links.gpkg")
```

Network-distance edges follow the route geometry, so the exported layer shows the streets used. `knn_graph` and `fixed_radius_graph` also take `target_gdf` for links from one set of points to another.

## Compare proximity graphs

All point builders share one interface, so relations can be exchanged to test how far a result depends on the definition of neighbours.

```python
candidates = {
    "knn": c2g.knn_graph(facilities, k=3),
    "radius": c2g.fixed_radius_graph(facilities, radius=150),
    "delaunay": c2g.delaunay_graph(facilities),
    "gabriel": c2g.gabriel_graph(facilities),
    "relative": c2g.relative_neighborhood_graph(facilities),
    "tree": c2g.euclidean_minimum_spanning_tree(facilities),
    "waxman": c2g.waxman_graph(facilities, beta=0.8, r0=100, seed=0),
}
for name, (_, links) in candidates.items():
    print(f"{name:10} {len(links):3} links, mean length {links['weight'].mean():.0f} m")
```

## Link different layers

```python
# Which facilities fall inside each zone?
grouped_nodes, grouped_edges = c2g.group_nodes(zones, facilities)
contains = grouped_edges[("polygon", "covers", "point")]
per_zone = contains.groupby(level=0).size().reindex(zones.index, fill_value=0)

# Link every zone to its two closest facilities. Naming source and target types
# returns one relation; omitting them also builds facility -> zone
_, links = c2g.bridge_nodes(
    {"zone": zones, "facility": facilities},
    proximity_method="knn",
    k=2,
    source_node_types=["zone"],
    target_node_types=["facility"],
)
zone_to_facility = links[("zone", "is_nearby", "facility")]  # distance in "weight"
```

Combine the returned dictionaries with other layers to form one multi-layer graph, for example `{**links, ("zone", "touches", "zone"): edges}`. Keep one dictionary for nodes and one for edges.
