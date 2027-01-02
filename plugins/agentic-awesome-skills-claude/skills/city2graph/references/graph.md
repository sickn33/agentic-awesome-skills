# Graph: PyTorch Geometric

Read this to turn spatial layers into tensors for graph neural networks and to bring embeddings or predictions back to GIS. Conversion to NetworkX and rustworkx is in `utils.md`.

- [Functions](#functions)
- [Convert and return](#convert-and-return)
- [Train a model and map the predictions](#train-a-model-and-map-the-predictions)

Examples run in order and read `parcels.gpkg` (polygons with `parcel_id`, `land_use`, and a partly missing `land_price`) and `facilities.gpkg` (points with `category`).

## Functions

Requires PyTorch and PyTorch Geometric (`pip install "city2graph[cpu]"` or CUDA extra).

| Function | Key Parameters | Returns | Notes |
| :--- | :--- | :--- | :--- |
| `is_torch_available` | *(none)* | `bool` | Returns `True` when PyTorch Geometric is importable. |
| `gdf_to_pyg` | `nodes`, `edges=None`, `node_feature_cols=None`, `node_label_cols=None`, `edge_feature_cols=None`, `device=None`, `dtype=None`, `keep_geom=True`, `directed=False`, `reverse_edge_types="auto"`, `multigraph=False` | `Data \| HeteroData` | Returns `Data` for one layer and `HeteroData` for several. Text, boolean, categorical, and misspelt feature columns are skipped without an error. For several layers, `edge_feature_cols` needs full keys such as `{("parcel", "is_nearby", "poi"): ["weight"]}`, and other keys give empty features. Undirected multi-layer input gains reverse relations named `rev_<relation>`. Preserves original IDs, CRS, and geometries when `keep_geom=True`. |
| `pyg_to_gdf` | `data`, `node_types=None`, `edge_types=None`, `keep_geom=True`, `additional_node_cols=None`, `additional_edge_cols=None` | `(nodes, edges)` | Restores IDs, geometry, and features. New tensors such as predictions return only when named in `additional_node_cols`, a list for `Data` or a dictionary by node type for `HeteroData`. |
| `nx_to_pyg` | `graph`, `node_feature_cols=None`, `node_label_cols=None`, `edge_feature_cols=None`, `device=None`, `dtype=None`, `keep_geom=True`, `directed=None` | `Data \| HeteroData` | Direct NetworkX to PyG conversion. |
| `pyg_to_nx` | `data`, `keep_geom=True`, `additional_node_cols=None`, `additional_edge_cols=None` | `nx.Graph` | Direct PyG to NetworkX conversion. |
| `validate_pyg` | `data` | `GraphMetadata` | Validates a `Data` or `HeteroData` object and returns structured metadata. |

## Convert and return

Requires PyTorch and PyTorch Geometric (`pip install "city2graph[cpu]"`).

```python
import geopandas as gpd
import torch
import city2graph as c2g

parcels = gpd.read_file("parcels.gpkg").to_crs(27700).set_index("parcel_id")
parcels["area_m2"] = parcels.area
assert c2g.is_torch_available(), "install city2graph[cpu] first"
nodes, edges = c2g.contiguity_graph(parcels)

data = c2g.gdf_to_pyg(nodes, edges, node_feature_cols=["area_m2"], edge_feature_cols=["weight"])
c2g.validate_pyg(data)  # raises if the object cannot be converted back
if not torch.isfinite(data.x).all() or not (data.x[:, 0] > 0).all():
    raise ValueError("Check parcel areas before taking logarithms")
data.score = torch.log(data.x[:, 0])
scored, _ = c2g.pyg_to_gdf(data, additional_node_cols=["score"])  # IDs, geometry, CRS restored

graph = c2g.pyg_to_nx(data)  # NetworkX without a detour through GeoDataFrames
same = c2g.nx_to_pyg(graph, node_feature_cols=["area_m2"])
```

Several layers work in the same way with dictionaries and return `HeteroData`. Output of `morphological_graph` can be passed directly.

## Train a model and map the predictions

The example predicts missing parcel prices from land use, size, neighbours, and nearby facilities.

```python
import geopandas as gpd
import numpy as np
import pandas as pd
import torch
from torch_geometric.nn import HeteroConv, SAGEConv
import city2graph as c2g

torch.manual_seed(0)
parcels = gpd.read_file("parcels.gpkg").to_crs(27700).set_index("parcel_id")
facilities = gpd.read_file("facilities.gpkg").to_crs(27700)

# Only numeric columns become features. Text, boolean, and misspelt columns are skipped
# without an error, so one-hot encode as float and check the width of x afterwards
land_use = pd.get_dummies(parcels["land_use"], prefix="use", dtype=float)
category = pd.get_dummies(facilities["category"], prefix="cat", dtype=float)
if not (np.isfinite(parcels.area) & (parcels.area > 0)).all():
    raise ValueError("Provide positive, finite parcel areas")
parcels = parcels.join(land_use).assign(log_area=np.log(parcels.area))
pois = facilities.join(category)

# Scale features and targets with training parcels only
observed = parcels["land_price"].notna()
train = observed & (np.random.default_rng(0).random(len(parcels)) < 0.8)
prices = parcels.loc[observed, "land_price"]
if not (np.isfinite(prices) & (prices > 0)).all():
    raise ValueError("Check observed prices before log scaling")
if train.sum() < 2 or not (observed & ~train).any():
    raise ValueError("Need at least two training and one held-out observation")
if parcels.loc[train, ["log_area", "land_price"]].nunique().min() < 2:
    raise ValueError("Training area and price must each vary")
for column in ["log_area"]:
    parcels[column] = (parcels[column] - parcels.loc[train, column].mean()) / parcels.loc[
        train, column
    ].std()
log_price = np.log(parcels["land_price"])
centre, spread = log_price[train].mean(), log_price[train].std()
parcels["target"] = (log_price - centre) / spread

touches = c2g.contiguity_graph(parcels, contiguity="rook")[1].sort_index()
_, near = c2g.bridge_nodes(
    {"parcel": parcels, "poi": pois}, k=3, source_node_types=["parcel"], target_node_types=["poi"]
)
parcel_features = [*land_use.columns, "log_area"]
data = c2g.gdf_to_pyg(
    {"parcel": parcels, "poi": pois},
    {("parcel", "touches", "parcel"): touches, **near},
    node_feature_cols={"parcel": parcel_features, "poi": list(category.columns)},
    node_label_cols={"parcel": ["target"]},
)  # undirected by default: also adds ("poi", "rev_is_nearby", "parcel")
assert data["parcel"].x.shape[1] == len(parcel_features)
assert data["poi"].x.shape[1] == len(category.columns) > 0


class PriceModel(torch.nn.Module):
    def __init__(self, edge_types, hidden=32):
        super().__init__()
        self.first, self.second = (
            HeteroConv({t: SAGEConv((-1, -1), hidden) for t in edge_types}) for _ in range(2)
        )
        self.out = torch.nn.Linear(hidden, 1)

    def forward(self, x, edge_index):
        x = {k: v.relu() for k, v in self.first(x, edge_index).items()}
        return self.out(self.second(x, edge_index)["parcel"].relu()).squeeze(-1)


model = PriceModel(data.edge_types)
train_mask = torch.tensor(train.to_numpy())  # rows keep the GeoDataFrame order
target = data["parcel"].y.squeeze(-1)  # missing labels stay NaN, so always mask the loss
with torch.no_grad():
    model(data.x_dict, data.edge_index_dict)  # initialise lazy layers
optimiser = torch.optim.Adam(model.parameters(), lr=0.01, weight_decay=1e-3)
for _ in range(200):
    optimiser.zero_grad()
    prediction = model(data.x_dict, data.edge_index_dict)
    loss = torch.nn.functional.mse_loss(prediction[train_mask], target[train_mask])
    loss.backward()
    optimiser.step()

with torch.no_grad():
    data["parcel"].predicted = model(data.x_dict, data.edge_index_dict)

# New tensors return to GIS only when they are named here
mapped, _ = c2g.pyg_to_gdf(data, additional_node_cols={"parcel": ["predicted"]})
parcels["predicted_price"] = np.exp(mapped["parcel"]["predicted"] * spread + centre)
held_out = observed & ~train
baseline = parcels["land_use"].map(parcels[train].groupby("land_use")["land_price"].median())
baseline = baseline.astype(float).fillna(parcels.loc[train, "land_price"].median())
for name, guess in {"model": parcels["predicted_price"], "land-use median": baseline}.items():
    if not np.isfinite(guess[held_out]).all():
        raise ValueError("Both models must cover the same held-out parcels")
    error = (guess - parcels["land_price"])[held_out].abs().median()
    print(f"{name}: median absolute error on held-out parcels {error:,.0f}")

# Predictions for training parcels have been seen by the model, so mark them
parcels["role"] = np.select([train, held_out], ["training", "held out"], "no observed price")
columns = ["land_use", "land_price", "predicted_price", "role", "geometry"]
parcels[columns].to_file("predictions.gpkg")
```

- Random hold-out parcels sit next to training parcels and flatter the model. To predict areas without observations, hold out whole blocks, for example all parcels with the same `(parcels.centroid.x // 1000, parcels.centroid.y // 1000)`, and repeat until each block was left out once.
- A graph model is worthwhile only if it improves on simple ones. Besides the land-use median, try a regression or random forest with distances to facilities as columns.
- `SAGEConv` treats all linked facilities alike. If distance matters, use a layer that takes edge features, such as `GATv2Conv(..., edge_dim=1)`, and pass `data.edge_attr_dict`.
- Pass `directed=True`, or `c2g.canonicalize_edges(edges)`, when an edge table already holds both `(u, v)` and `(v, u)`. Otherwise `gdf_to_pyg` raises `Ambiguous undirected input`.
- For a single-layer graph, pass plain GeoDataFrames and lists in place of dictionaries. The result is `Data` instead of `HeteroData`.
