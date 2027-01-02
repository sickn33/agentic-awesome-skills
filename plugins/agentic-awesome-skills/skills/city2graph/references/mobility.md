# Mobility: Origin-Destination Flows

Read this for commuting, migration, bike-share, freight, or any table of movement between places: hubs, functional regions, strongest corridors, and net flows.

- [Functions](#functions)
- [Origin-destination flows](#origin-destination-flows)
- [From a square matrix](#from-a-square-matrix)
- [Net flows and undirected totals](#net-flows-and-undirected-totals)
- [Stable communities, larger areas, and a flow map](#stable-communities-larger-areas-and-a-flow-map)
- [Notes](#notes)

Examples run in order and read `zones.gpkg` (polygons with a unique `zone_id`) and `od.csv` (`origin`, `destination`, `flow`).

## Functions

| Function | Key Parameters | Returns | Notes |
| :--- | :--- | :--- | :--- |
| `od_matrix_to_graph` | `od_data: DataFrame \| ndarray`, `zones_gdf`, `zone_id_col=None`, `*, matrix_type="edgelist"`, `source_col="source"`, `target_col="target"`, `weight_cols=None`, `threshold=None`, `threshold_col=None`, `include_self_loops=False`, `compute_edge_geometry=True`, `directed=True`, `as_nx=None` | `(nodes_gdf, edges_gdf)` or `nx.Graph` / `nx.DiGraph` | Accepts an edge list or a square matrix (`matrix_type="adjacency"`). Flows within a zone are left out by default, and rows with unknown zones are dropped with a warning. Preserves zone polygons on nodes and builds centroid-to-centroid edge LineStrings when `compute_edge_geometry=True`. |

## Origin-destination flows

```python
import geopandas as gpd
import networkx as nx
import pandas as pd
import city2graph as c2g

zones = gpd.read_file("zones.gpkg").to_crs(27700)
od = pd.read_csv("od.csv")
if od[["origin", "destination", "flow"]].isna().any().any() or not od["flow"].between(0, float("inf"), inclusive="left").all() or od["flow"].sum() <= 0:
    raise ValueError("Check zone IDs and flow counts before aggregation")

flow_nodes, flow_edges = c2g.od_matrix_to_graph(
    od,
    zones,
    zone_id_col="zone_id",
    source_col="origin",
    target_col="destination",
    weight_cols=["flow"],
    directed=True,
    include_self_loops=True,  # default False silently leaves out flows within a zone
)

# Confirm how much of the table reached the graph: rows with unknown zone IDs are dropped
print(f"flow kept: {flow_edges['flow'].sum() / od['flow'].sum():.1%}")

# Rank destinations with and without flows that stay inside the zone
origin, destination = (flow_edges.index.get_level_values(i) for i in (0, 1))
between = flow_edges[origin != destination]
flow_nodes["inflow"] = between.groupby(level=1)["flow"].sum()
flow_nodes["internal"] = flow_edges[origin == destination].groupby(level=0)["flow"].sum()
flow_nodes = flow_nodes.fillna({"inflow": 0, "internal": 0})

# Does the table hold what its name says? Commuting is lopsided: business districts mostly receive
flow_nodes["outflow"] = between.groupby(level=0)["flow"].sum()
flow_nodes = flow_nodes.fillna({"outflow": 0})
balance = flow_nodes["inflow"].corr(flow_nodes["outflow"])
print(f"correlation of inflow and outflow: {balance:.2f}")  # near 1: house moves or round trips?

# Communities of strongly connected zones (map graph integers back to zone IDs)
flow_graph = c2g.gdf_to_nx(flow_nodes, between, directed=True)
zone_of = nx.get_node_attributes(flow_graph, "_original_index")
communities = nx.community.louvain_communities(flow_graph, weight="flow", seed=0)
for label, members in enumerate(communities):
    flow_nodes.loc[[zone_of[m] for m in members], "community"] = label

# Draw only the largest flows; a full OD table is unreadable on a map
top_flows = between.nlargest(50, "flow")
flow_nodes.drop(columns="zone_id", errors="ignore").to_file("flows.gpkg", layer="zones")
top_flows.reset_index().to_file("flows.gpkg", layer="top_flows")
```

## From a square matrix

```python
matrix = od.pivot_table(index="origin", columns="destination", values="flow", aggfunc="sum", fill_value=0)
matrix = matrix.reindex(index=zones["zone_id"], columns=zones["zone_id"], fill_value=0)
matrix_nodes, matrix_edges = c2g.od_matrix_to_graph(
    matrix, zones, zone_id_col="zone_id", matrix_type="adjacency"
)  # values are in the "weight" column, and zero flows are left out
```

## Net flows and undirected totals

```python
both = between["flow"].rename_axis(["a", "b"])
opposite = both.swaplevel().rename_axis(["a", "b"]).reindex(both.index, fill_value=0)
net = both - opposite  # positive: more movement from a to b than back

# One row per pair of zones, with flows in both directions added up
_, pairs = c2g.od_matrix_to_graph(
    od,
    zones,
    zone_id_col="zone_id",
    source_col="origin",
    target_col="destination",
    weight_cols=["flow"],
    directed=False,
)
```

Compare flows with travel time by joining `network_costs` between zone points on the same index (see `utils.md`).

## Stable communities, larger areas, and a flow map

```python
import matplotlib.pyplot as plt

# Repeat with other seeds. Zones that change group often lie on a soft boundary
runs = [
    {zone_of[m]: label for label, members in enumerate(found) for m in members}
    for found in (
        nx.community.louvain_communities(flow_graph, weight="flow", seed=seed) for seed in range(10)
    )
]
members = pd.DataFrame(runs).T.reindex(flow_nodes.index)  # zones in rows, runs in columns
print("number of communities per run:", sorted(members.nunique()))
for label, group in flow_nodes.groupby(
    "community"
):  # largest fraction of members assigned to the same group per run
    same = members.loc[group.index].apply(lambda run: run.value_counts(normalize=True).max())
    print(f"community {label:.0f}: {len(group)} zones, {same.mean():.0%} mean largest-group share")

# The strongest zone pairs are often short hops, so also add flows up to larger areas
area_of = flow_nodes["community"]  # or a column with the district of each zone
by_area = (
    between["flow"]
    .groupby(
        [
            between.index.get_level_values(0).map(area_of).rename("from_area"),
            between.index.get_level_values(1).map(area_of).rename("to_area"),
        ]
    )
    .sum()
)

# To map them, draw lines between the points of the larger areas
centres = flow_nodes.dissolve(area_of.rename("area")).representative_point()
print(by_area[by_area.index.get_level_values(0) != by_area.index.get_level_values(1)].nlargest(5))

# Arrows show direction, which plain lines hide when both directions overlap
fig, ax = plt.subplots(figsize=(8, 8))
flow_nodes.plot(ax=ax, color="0.93", edgecolor="white")
for line, flow in zip(top_flows.geometry, top_flows["flow"]):
    start, end = line.coords[0], line.coords[-1]
    width = 0.5 + 4 * flow / top_flows["flow"].max()
    style = {
        "arrowstyle": "-|>,head_width=0.15,head_length=0.3",  # larger heads hide short hops
        "lw": width,
        "color": "tab:red",
        "connectionstyle": "arc3,rad=0.2",
    }
    ax.annotate("", xy=end, xytext=start, arrowprops=style)
ax.set_axis_off()
fig.savefig("flow_map.png", dpi=200, bbox_inches="tight")
```

## Notes

- If inflow and outflow are nearly equal in every zone, or a known business district receives few people, say at the top of the answer that the rows may be house moves or round trips. Employment hubs cannot be ranked from them.
- Compare zone IDs on both sides before building, and report unmatched rows and the share of flow within zones.
- `weight` in NetworkX centrality means **cost** for shortest-path measures and **strength** for degree, PageRank, and community detection. A large flow is a strength. Do not pass it as a distance to betweenness or closeness.
- `threshold=` drops small flows. State the share removed.
- Flows between administrative areas depend on zone size. Compare rates as well as counts.
