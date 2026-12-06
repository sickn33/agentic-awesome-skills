# Metapath: Indirect Links Across Layers

Read this when two places are related through something else: shops reachable from each other within ten minutes, buildings that share a street, or homes linked to jobs by a station.

- [Functions](#functions)
- [Links within a time or distance, or along a sequence](#links-within-a-time-or-distance-or-along-a-sequence)

The example reads `roads.gpkg` (LineStrings split at junctions) and `facilities.gpkg` (points).

## Functions

| Function | Key Parameters | Returns | Notes |
| :--- | :--- | :--- | :--- |
| `add_metapaths` | `graph=None`, `nodes=None`, `edges=None`, `sequence: list[tuple[str, str, str]] \| None = None`, `new_relation_name=None`, `edge_attr=None`, `edge_attr_agg="sum"`, `directed=False`, `trace_path=False`, `multigraph=False`, `as_nx=False` | `(nodes_dict, edges_dict)` or `nx.Graph` | Materialises composite edges following an explicit sequence of edge-type triplets, optionally aggregating edge attributes (`"sum"`, `"mean"`, etc.) and tracing traversed geometries (`trace_path=True`). |
| `add_metapaths_by_weight` | `graph=None`, `nodes=None`, `edges=None`, `weight=None`, `threshold=None`, `new_relation_name=None`, `min_threshold=0.0`, `edge_types=None`, `endpoint_type=None`, `directed=False`, `multigraph=False`, `as_nx=False` | `(nodes_dict, edges_dict)` or `nx.Graph` | Connects nodes of `endpoint_type` reachable within `[min_threshold, threshold]` total edge `weight` across the heterogeneous graph. |

## Links within a time or distance, or along a sequence

`add_metapaths` follows a fixed sequence of relations. `add_metapaths_by_weight` links every pair of one node type within a total cost.

```python
import geopandas as gpd
import city2graph as c2g

roads = gpd.read_file("roads.gpkg").to_crs(27700).explode(ignore_index=True)
nodes, edges = c2g.segments_to_graph(roads, directed=False)
facilities = gpd.read_file("facilities.gpkg").to_crs(27700)
layers = {"facility": facilities, "junction": nodes}
_, access = c2g.bridge_nodes(
    layers, k=1, source_node_types=["facility"], target_node_types=["junction"]
)
relations = {
    ("junction", "street", "junction"): edges.assign(travel_time_sec=edges.length / 1.25),
    **{r: t.assign(travel_time_sec=t["weight"] / 1.25) for r, t in access.items()},
}

_, linked = c2g.add_metapaths_by_weight(
    nodes=layers,
    edges=relations,
    weight="travel_time_sec",
    threshold=600,
    new_relation_name="within_10min",
    endpoint_type="facility",
)
within = linked[("facility", "within_10min", "facility")]

_, linked = c2g.add_metapaths(
    nodes=layers,
    edges=relations,
    sequence=[
        ("facility", "is_nearby", "junction"),
        ("junction", "street", "junction"),
        ("junction", "is_nearby", "facility"),
    ],
    new_relation_name="one_street_apart",
)
```

An empty result is valid when no pair satisfies the rule. Check the count before using the relation.

- Both functions return all layers and relations, with the new relation added. Take the new one by its key, as in the first example.
- `edge_attr="travel_time_sec"` in `add_metapaths` adds up that column along the path, and `trace_path=True` keeps the route geometry.
- The number of links grows quickly with longer sequences and larger budgets. Try a small area first.
- The examples walk in both directions. Pass `directed=True` when a layer is directed.
