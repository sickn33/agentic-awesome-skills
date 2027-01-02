# Transportation: GTFS, OpenStreetMap, and GBFS

Read this for GTFS or GBFS data, cities without a feed, walk-plus-transit catchments and travel times, service frequency, stop centrality, and proposed or changed lines.

- [Functions](#functions)
- [Get a feed](#get-a-feed)
- [Turn a feed into a graph](#turn-a-feed-into-a-graph)
- [Walking and public transport together](#walking-and-public-transport-together)
- [Catchments and travel times](#catchments-and-travel-times)
- [Test a proposed line](#test-a-proposed-line)
- [Frequency and stop centrality](#frequency-and-stop-centrality)
- [Single trips and legs](#single-trips-and-legs)
- [Shared bikes and scooters (GBFS)](#shared-bikes-and-scooters-gbfs)
- [Before reporting](#before-reporting)

City2Graph summarises a timetable into average ride times and frequencies over a time window. It answers "what can typically be reached between 08:00 and 09:00". It does not find the itinerary for one exact departure with timed connections.

Examples run in order and read `gtfs.zip` (any GTFS feed), `roads.gpkg` (walkable LineStrings split at junctions), `homes.gpkg`, `facilities.gpkg`, and `proposed_stops.gpkg` (points in running order with `stop_id`, `stop_name`, and `minutes` from the first stop).

## Functions

| Function / Class | Key Parameters | Returns | Notes |
| :--- | :--- | :--- | :--- |
| `load_gtfs` | `path`, `*, include_metadata=True` | `duckdb.DuckDBPyConnection` | Loads a GTFS ZIP archive directly into in-memory DuckDB tables. |
| `load_osm_transport` | `services=None`, `*, agency=None`, `area=None`, `place_name=None`, `route_name=None`, `route_ref=None`, `relation_ids=None`, `modes=None`, `pattern_ids=None`, `stop_level="station"`, `on_invalid="skip"`, `data=None`, `overwrite_source=False`, `endpoint="https://overpass-api.de/api/interpreter"`, `timeout=180.0`, `use_source_tags=True`, `**gtfs_options` | `duckdb.DuckDBPyConnection` | Fetches OSM public transport route relations and builds a synthetic GTFS feed in DuckDB. Supported `modes`: `"tram"`, `"light_rail"`, `"subway"`, `"train"`, `"bus"`, `"trolleybus"`, `"ferry"`, `"monorail"`, `"funicular"`. Precedence per operating field: user setting -> OSM tag -> documented default. |
| `create_gtfs` | `data: TransportData`, `services=None`, `*, agency=None`, `calendar=None`, `calendar_dates=None`, `speed_kph=None`, `dwell_time_secs=None`, `distance_method=None`, `start_time=None`, `end_time=None`, `headway_secs=None`, `group_headway_secs=None`, `pattern_ids=None`, `service_date=None`, `optional_tables=None` | `duckdb.DuckDBPyConnection` | Builds a GTFS feed from explicit `routes`, `stops`, `patterns`, and `stop_sequences` tables (no OSM download required). |
| `get_gtfs_summary` | `con` | `dict[str, pd.DataFrame]` | For generated feeds only. Keys: `summary`, `assumptions`, `services`, `edges`. |
| `save_gtfs` | `con`, `path`, `*, include_metadata=True`, `overwrite=False` | `Path` | Validates and exports supported GTFS tables as a standard `.zip` archive. |
| `travel_summary_graph` | `con`, `start_time=None`, `end_time=None`, `calendar_start=None`, `calendar_end=None`, `as_nx=None`, `directed=False`, `use_frequencies=True`, `*, interpolate_stop_times=False` | `(nodes_gdf, edges_gdf)` or `nx.Graph` / `nx.DiGraph` | Stops (WGS84) and consecutive stop-to-stop edges. `travel_time_sec` is ride time from departure to the next arrival, without waiting, changing, or standing at stops. `frequency` is the total number of departures in the selected dates and time window. Dates are `YYYYMMDD`, and times are `HH:MM:SS`. |
| `get_od_pairs` | `con`, `start_date=None`, `end_date=None`, `include_geometry=True`, `directed=False`, `*, interpolate_stop_times=False` | `pd.DataFrame \| GeoDataFrame` | One row per trip leg with `orig_stop_id`, `dest_stop_id`, timestamps, and `travel_time_sec`. Large for a whole feed, so set the dates. |
| `load_gbfs` | `path` | `duckdb.DuckDBPyConnection` | Loads GBFS shared-mobility JSON feeds from a directory into DuckDB with point geometries. |
| `TransportData` / `GTFSGenerationWarning` | Typed container and warning class | N/A | Input contract for `create_gtfs` and warning raised when synthetic defaults or exclusions are used. |

## Get a feed

| Starting point | Call |
| :--- | :--- |
| A GTFS ZIP | `con = c2g.load_gtfs("gtfs.zip")` |
| No feed: OpenStreetMap routes | `con = c2g.load_osm_transport(place_name=..., modes=[...])` |
| Own routes, stops, and headways | `con = c2g.create_gtfs({...}, headway_secs=...)`, see [Test a proposed line](#test-a-proposed-line) |
| A folder of GBFS JSON files | `con = c2g.load_gbfs("gbfs/")` |

All four return a DuckDB connection. Use a disposable in-memory copy for the examples that replace tables. Export GTFS connections only with `c2g.save_gtfs(con, "feed.zip")`. GBFS uses a different schema.

For a city without a feed:

<!-- requires-network -->
```python
import city2graph as c2g

con = c2g.load_osm_transport(
    area=[139.55, 35.55, 139.92, 35.82],  # min lon, min lat, max lon, max lat, or place_name="..."
    modes=["subway", "train", "light_rail", "monorail"],
    service_date="20261104",  # otherwise the day of generation, so reruns differ
)
report = c2g.get_gtfs_summary(con)  # dictionary: summary, assumptions, services, edges
print(report["summary"].T)
notes = report["assumptions"]  # one row per value, with its origin in "kind"
print(notes[notes["field"] == "headway_secs"].groupby("kind").size())  # "default" is assumed
c2g.save_gtfs(con, "from_osm_gtfs.zip")
```

OpenStreetMap supplies lines, stops, and stopping order, and only sometimes an interval or duration. City2Graph fills the rest with modelling assumptions:

| Setting | Default | Override |
| :--- | :--- | :--- |
| Service window | 06:00 to 22:00 every day | `start_time`, `end_time` |
| Headway | 15 minutes per route and direction, shared among its stopping patterns. Where OpenStreetMap gives no direction, both directions share it, so each gets half the trains | `group_headway_secs` per route, or `headway_secs` per pattern |
| Average speed including stops | Rail 60, subway 35, tram and monorail 25, bus 20 km/h | `speed_kph` |
| Date | One week from the day of generation | `service_date`, `calendar` |

These are not timetable values. State how many lines use a source interval and how many use the default, and test another headway when the conclusion depends on it. An override replaces intervals found in OpenStreetMap as well. To change selected lines only, pass a `services` table with `pattern_id` and `headway_secs`.

- The public server often refuses large or repeated requests (HTTP 429, 502, 504). Wait and try again, use only the modes needed, and work from the saved ZIP afterwards. Single lines with `relation_ids=[...]` often succeed when a whole region fails.
- Read `report["assumptions"]` for excluded routes. One unnamed platform can remove a whole line. Supply the missing name with `data={"stops": ...}` using the `stop_id` from the message, and generate again.
- OpenStreetMap also holds express and extra-fare services, such as high-speed trains. For ordinary fares, use a filtered copy with matching trip and stop-time records. Preserve the source.
- **Compare a few ride times with published ones.** One average speed per mode is too fast for closely spaced stops and too slow for expresses, which can enlarge a catchment by half. On the `rides` of the next section, a running speed plus a fixed loss per stop fits both, such as `rides.to_crs(crs).length / (70 / 3.6) + 60` seconds, adjusted until the known times agree.

## Turn a feed into a graph

`travel_summary_graph` returns stops and stop-to-stop edges with `travel_time_sec` (riding only) and `frequency` (departures in the whole period selected).

```python
import geopandas as gpd
import pandas as pd
import city2graph as c2g

con = c2g.load_gtfs("gtfs.zip")
date, start, end = "20261104", "08:00:00", "09:00:00"  # one weekday inside the feed period
print(con.execute("SHOW TABLES").df()["name"].tolist())  # dates: calendar, calendar_dates, or both

stops, hops = c2g.travel_summary_graph(
    con,
    directed=True,
    calendar_start=date,
    calendar_end=date,
    start_time=start,
    end_time=end,
)
```

Always set the date and the time window. Without them, `frequency` adds up every day in the feed and night services enter the averages. A feed may define its dates in `calendar`, `calendar_dates`, or both. A date outside the feed raises an error, and an empty edge table means that nothing runs at that time, as on some holidays.

Check that the date is typical and which modes the feed holds. Timetables that overlap around a change of service count the same trains twice, sometimes for months, and one agency's feed often lacks other operators' rail lines:

```python
for day in ["20261104", "20261111", "20261118"]:  # the same weekday in several weeks
    same_day = dict(calendar_start=day, calendar_end=day, start_time=start, end_time=end)
    print(day, int(c2g.travel_summary_graph(con, **same_day)[1]["frequency"].sum()))
# If totals differ, count the departures of each line at one station and compare with its known
# headway. The most common total is wrong when a double timetable lasts for months
print(con.execute("SELECT route_type, count(*) AS n FROM routes GROUP BY ALL").df())
```

In this graph all lines share one node per stop, so changing line costs nothing and waiting is missing. That is suitable for service maps and centrality. For catchments and travel times, give each line its own platform at each stop:

```python
def skip_unserved(con):
    """Remove rows where a trip passes a stop and nobody can get on or off."""
    for column in ["pickup_type", "drop_off_type"]:  # optional in GTFS
        con.execute(f"ALTER TABLE stop_times ADD COLUMN IF NOT EXISTS {column} VARCHAR")
    con.execute("DELETE FROM stop_times WHERE pickup_type = '1' AND drop_off_type = '1'")


def platform_graph(con, date, start, end, max_wait_sec=900):
    """Build one platform per stop, line, and direction, with its expected wait.

    The stop tables in `con` are replaced, so call this last or on a fresh connection.
    """
    skip_unserved(con)
    con.execute("ALTER TABLE trips ADD COLUMN IF NOT EXISTS direction_id VARCHAR")
    con.execute("""
        CREATE OR REPLACE TABLE platforms AS
        SELECT DISTINCT st.stop_id AS physical_stop_id, t.route_id, t.direction_id,
               concat_ws('|', st.stop_id, t.route_id, t.direction_id) AS platform_id
        FROM stop_times st JOIN trips t USING (trip_id)
    """)
    con.execute("""
        CREATE OR REPLACE TABLE stop_times AS
        SELECT st.* REPLACE (concat_ws('|', st.stop_id, t.route_id, t.direction_id) AS stop_id)
        FROM stop_times st JOIN trips t USING (trip_id)
    """)
    con.execute("""
        CREATE OR REPLACE TABLE stops AS
        SELECT s.* REPLACE (p.platform_id AS stop_id), p.physical_stop_id, p.route_id
        FROM platforms p JOIN stops s ON s.stop_id = p.physical_stop_id
    """)
    platforms, rides = c2g.travel_summary_graph(
        con,
        directed=True,
        calendar_start=date,
        calendar_end=date,
        start_time=start,
        end_time=end,
    )
    window_sec = (pd.Timedelta(end) - pd.Timedelta(start)).total_seconds()
    if window_sec <= 0:
        raise ValueError("Use an increasing time window")
    rides = rides[rides["frequency"] >= 1].copy()  # a service that is ending cannot be boarded
    # A ride is counted only if it also arrives inside the window
    per_sec = rides["frequency"] / (window_sec - rides["travel_time_sec"]).clip(lower=60)
    # Half the headway on average. Platforms without departures are only for getting off
    platforms["wait_sec"] = (0.5 / per_sec.groupby(level=0).sum()).clip(upper=max_wait_sec)
    # Ride times leave out standing at stops, so add it to the ride that follows
    standing = con.execute("""
        SELECT stop_id, avg(time_to_seconds(departure_time) - time_to_seconds(arrival_time)) AS sec
        FROM stop_times GROUP BY stop_id
    """).df()
    standing = standing.set_index("stop_id")["sec"].reindex(rides.index.get_level_values(0))
    rides["travel_time_sec"] += standing.fillna(0).to_numpy()
    served = rides.index.get_level_values(0).union(rides.index.get_level_values(1))
    return platforms.loc[served.unique()], rides


platforms, rides = platform_graph(con, date, start, end)
```

Lines that share a corridor are counted separately, which overstates the wait where a passenger can take any of them. Branches of one line share a platform, which understates it, because the next train may go to another branch. Some feeds give one line several `route_id` values, for example one per timetable version. That splits its departures and overstates the wait. Compare `route_short_name` with `route_id` in `routes`, and replace `route_id` in `trips` by the line name if needed. Do this only where `direction_id` is filled and consistent, which is rarely so in generated feeds.

## Walking and public transport together

```python
crs = 27700
walk_speed = 1.25  # metres per second, 4.5 km/h

roads = gpd.read_file("roads.gpkg").to_crs(crs).explode(ignore_index=True)
streets, walk = c2g.segments_to_graph(roads, directed=False)
streets, walk = c2g.remove_isolated_components((streets, walk))
walk = c2g.symmetrize_edges(walk)  # people walk both ways in the directed graph below
walk["travel_time_sec"] = walk.length / walk_speed


def combine(platforms, rides, boarding_sec=60, max_access_m=300):
    """Join platforms to the closest street junction and add boarding and waiting time.

    Use boarding_sec=0 for stops on the street, and more for deep or large stations.
    """
    platforms, rides = platforms.to_crs(crs), rides.to_crs(crs)
    layers = {"street": streets[["geometry"]], "platform": platforms[["geometry", "wait_sec"]]}
    _, links = c2g.bridge_nodes(
        layers, k=1, source_node_types=["platform"], target_node_types=["street"]
    )
    leave = links[("platform", "is_nearby", "street")]
    too_far = leave["weight"] > max_access_m
    if too_far.any():
        names = platforms.loc[leave.index[too_far].get_level_values(0), "stop_name"].unique()
        print(f"{len(names)} stops are over {max_access_m} m from a street, such as {names[:5]}")
    leave = leave[~too_far]  # still served by the line, but nobody gets on or off there
    walk_sec = leave["weight"] / walk_speed
    leave = leave.assign(travel_time_sec=walk_sec)[["geometry", "travel_time_sec"]]
    wait = platforms["wait_sec"].reindex(leave.index.get_level_values(0)).to_numpy()
    enter = leave.assign(travel_time_sec=walk_sec + wait + boarding_sec)
    # Level names decide the direction, so rename them after swapping
    enter = enter[enter["travel_time_sec"].notna()].swaplevel().rename_axis(["source", "target"])
    relations = {
        ("street", "walk", "street"): walk[["geometry", "travel_time_sec"]],
        ("street", "board", "platform"): enter,
        ("platform", "ride", "platform"): rides[["geometry", "travel_time_sec"]],
        ("platform", "alight", "street"): leave,
    }
    return layers, relations


layers, relations = combine(platforms, rides)
network = c2g.gdf_to_nx(layers, relations, directed=True, multigraph=True)
```

- This illustrative model caps average waits at 900 seconds and omits the final walk from the snapped junction in the cost example. Check boarding restrictions, missing directions and platform ID collisions before using it. Changing line means leaving one platform, walking to the next, and waiting again, so transfers are paid for without extra code.
- Streets must surround **every** stop that can be reached in the longest threshold, including stops far outside the origin district. Otherwise passengers arrive at stations with no streets and the catchment is understated. `bridge_nodes(k=1)` links a stop to a street at any distance, so `combine` leaves out links that are too long and names the stops. Look at each one: it may lie outside the street data or have a wrong position.
- When streets are loaded only around stations, `remove_isolated_components` would delete all but one area. Keep every part that contains a stop instead.
- To decide how much street data to load, route over the rides alone first, and surround each stop reached within the limit by the distance that can be walked in the time left.
- For a whole region, use [costs instead of a NetworkX graph](#catchments-and-travel-times), which handles millions of edges in seconds.
- For streets from Overture Maps, see `data.md`. For road data in general, see `morphology.md`.

## Catchments and travel times

```python
place = gpd.GeoSeries(gpd.points_from_xy([-2.9926], [53.4036]), crs=4326).to_crs(crs).iloc[0]
origin = streets.geometry.loc[
    streets.distance(place).idxmin()
]  # start from a street, not a platform
limits = [300, 600, 900]  # seconds
not_streets = [relation for relation in relations if relation != ("street", "walk", "street")]


def catchment(graph, cut=None):
    """Return one polygon per threshold, drawn along reachable streets."""
    return c2g.create_isochrone(
        graph=graph,
        center_point=origin,
        threshold=limits,
        edge_attr="travel_time_sec",
        cut_edge_types=cut,  # used for travel time, left out of the drawing
        method="buffer",
        buffer_distance=40,
        fill_holes=True,
    )


with_transit = catchment(network, not_streets)
walking_only = catchment(c2g.gdf_to_nx(streets, walk, directed=True, multigraph=True))

comparison = pd.DataFrame(
    {
        "threshold_min": [limit / 60 for limit in limits],
        "walk_km2": walking_only.area.to_numpy() / 1e6,
        "walk_and_transit_km2": with_transit.area.to_numpy() / 1e6,
    }
)
print(comparison.round(3))
with_transit.to_file("catchments.gpkg", layer="walk_and_transit")
walking_only.to_file("catchments.gpkg", layer="walking")
```

- For a trip that starts at a stop, use the closest street to that stop. If the stop is far from every street, report it and correct its position first.
- A street is drawn only when both its ends are reached. Split long streets beforehand if the limits are short.
- Waiting is an average. With a long headway and a short limit, also show the result with no wait and with the full headway.

`gdf_to_nx` needs much memory for a whole region. There, take the cost of every junction from `network_costs` and draw the streets that are reached:

```python
junction_sec = c2g.network_costs(
    gpd.GeoDataFrame(geometry=[origin], crs=crs),
    streets,
    graph=(layers, relations),
    weight="travel_time_sec",
    directed=True,
    threshold=max(limits),
    connect_node_types="street",
).set_index("destination")["cost"]
ends = pd.DataFrame({k: walk.index.get_level_values(k).map(junction_sec) for k in (0, 1)})
street_sec = ends.max(axis=1, skipna=False).to_numpy()  # both ends must be reached
areas = [walk[street_sec <= limit].buffer(40).union_all() for limit in limits]
regional = gpd.GeoDataFrame({"threshold": limits}, geometry=areas, crs=crs)
```

Travel times between places use the same layers. `connect_node_types` keeps homes and facilities from being attached straight to a platform:

```python
homes = gpd.read_file("homes.gpkg").to_crs(crs)
homes = homes.set_geometry(homes.representative_point())  # origins must be points
facilities = gpd.read_file("facilities.gpkg").to_crs(crs)

times = c2g.network_costs(
    homes,
    facilities,
    graph=(layers, relations),
    weight="travel_time_sec",
    directed=True,
    threshold=2700,
    connect_node_types="street",
)  # columns origin, destination, cost; pairs beyond the threshold are absent
reached = times.groupby("origin").size().reindex(homes.index, fill_value=0)
```

## Test a proposed line

Describe the line in tables, build it with the same function, and add it to the existing platforms. The base network stays the same, so any difference comes from the new line.

```python
line_stops = gpd.read_file("proposed_stops.gpkg").to_crs(4326)
order = line_stops["stop_id"].tolist()
patterns = pd.DataFrame({"pattern_id": ["out", "back"], "route_id": "NEW1", "direction_id": [0, 1]})
minutes = line_stops["minutes"]
stop_sequences = pd.concat(
    pd.DataFrame(
        {
            "pattern_id": name,
            "stop_id": ids,
            "stop_sequence": range(len(ids)),
            # Seconds from the previous stop, empty at the first one
            "travel_time_secs": times.diff().abs().to_numpy() * 60,
        }
    )
    for name, ids, times in [("out", order, minutes), ("back", order[::-1], minutes[::-1])]
)
proposed = c2g.create_gtfs(
    {
        "routes": pd.DataFrame(
            {"route_id": ["NEW1"], "route_short_name": ["NEW1"], "route_type": [3]}  # 3 is bus
        ),
        "stops": line_stops[["stop_id", "stop_name", "geometry"]],
        "patterns": patterns,
        "stop_sequences": stop_sequences,
    },
    service_date=date,
    start_time="06:00:00",
    end_time="22:00:00",
    headway_secs=600,
)  # without planned times, leave out travel_time_secs and pass speed_kph, including stops
new_platforms, new_rides = platform_graph(proposed, date, start, end)

scenario_layers, scenario_relations = combine(
    pd.concat([platforms, new_platforms]), pd.concat([rides, new_rides])
)
scenario = c2g.gdf_to_nx(scenario_layers, scenario_relations, directed=True, multigraph=True)
with_new_line = catchment(scenario, not_streets)
gain = with_new_line.area.to_numpy() - with_transit.area.to_numpy()
print((gain / 1e6).round(3), "square kilometres added per threshold")
```

- Use a window inside the service hours. Trips still running at the edges of the window are counted only in part, which lowers the frequency of long legs.
- With `speed_kph`, distances between stops are straight lines unless `patterns` has a LineString geometry or `stop_sequences` a `distance_m` column.
- For a city with no existing service, skip the feed and call `combine(new_platforms, new_rides)`. Choose any `date`, and use it for both `service_date` and `platform_graph`.
- To remove or thin a service, delete its rows from `rides` or change `wait_sec`, then call `combine` again.
- To test a headway, rebuild only the proposed feed and compare the same thresholds.

## Frequency and stop centrality

Many feeds give every platform, or each side of the road, its own `stop_id`. Separate platforms break the network into pieces, split the score of one station, and rank quiet stops first. `parent_station` joins them, and is often empty for some stops. Combine it with distance:

```python
import networkx as nx


def merge_stations(con, merge_m=70):
    """Replace platforms by stations that share a parent or lie within `merge_m` metres."""
    skip_unserved(con)
    con.execute("ALTER TABLE stops ADD COLUMN IF NOT EXISTS parent_station VARCHAR")
    used = con.execute("""
        SELECT stop_id, stop_name, nullif(parent_station, '') AS parent_station,
               ST_X(geometry) AS lon, ST_Y(geometry) AS lat
        FROM stops SEMI JOIN stop_times USING (stop_id) WHERE geometry IS NOT NULL
    """).df()
    points = gpd.GeoDataFrame(
        used, geometry=gpd.points_from_xy(used["lon"], used["lat"]), crs=4326
    ).to_crs(crs)
    _, close = c2g.fixed_radius_graph(points.set_index("stop_id"), radius=merge_m)
    same = nx.Graph(list(close.index))
    same.add_nodes_from(used["stop_id"])
    same.add_edges_from(used.dropna(subset="parent_station")[["stop_id", "parent_station"]].values)
    station = {stop: min(group) for group in nx.connected_components(same) for stop in group}
    con.register("members", used.assign(station_id=used["stop_id"].map(station)))
    con.execute("""
        CREATE OR REPLACE TABLE stop_times AS
        SELECT st.* REPLACE (m.station_id AS stop_id)
        FROM stop_times st JOIN members m USING (stop_id)
    """)
    con.execute("""
        CREATE OR REPLACE TABLE stops AS
        SELECT station_id AS stop_id, min(stop_name) AS stop_name, count(*) AS platforms,
               ST_Point(median(lon), median(lat)) AS geometry
        FROM members GROUP BY station_id
    """)


station_feed = c2g.load_gtfs("gtfs.zip")
merge_stations(station_feed)
stations, hops = c2g.travel_summary_graph(
    station_feed,
    directed=True,
    calendar_start=date,
    calendar_end=date,
    start_time=start,
    end_time=end,
)
hops = hops[hops.index.get_level_values(0) != hops.index.get_level_values(1)]
in_use = hops.index.get_level_values(0).union(hops.index.get_level_values(1))
stations = stations[stations.index.isin(in_use)]  # stops without service would dilute the scores

hours = (pd.Timedelta(end) - pd.Timedelta(start)).total_seconds() / 3600
stations["departures_per_hour"] = hops.groupby(level=0)["frequency"].sum() / hours
stations["departures_per_hour"] = stations["departures_per_hour"].fillna(0)

hops["travel_time_sec"] = hops["travel_time_sec"].clip(lower=30)  # rounding can give 0 seconds
graph = c2g.gdf_to_nx(stations, hops, directed=True)
between = nx.betweenness_centrality(graph, weight="travel_time_sec")  # add k=, seed= if large
station_of = nx.get_node_attributes(graph, "_original_index")
stations["betweenness"] = pd.Series({station_of[n]: score for n, score in between.items()})

# One possible overall score. Show both parts, and test other weights
parts = stations[["departures_per_hour", "betweenness"]]
stations["importance"] = (parts / parts.max().replace(0, 1)).mean(axis=1)
print(stations.nlargest(10, "importance")[["stop_name", "departures_per_hour", "betweenness"]])
print([len(part) for part in nx.weakly_connected_components(graph)], "stations per part")
stations.to_file("station_importance.gpkg")
```

- Check the merge: list stations with many `platforms`, and look for large ones that stayed apart. Use a larger `merge_m` for rail than for buses, and fill `parent_station` by hand for stations linked by passages. Median platform positions avoid wrong parent coordinates.
- `departures_per_hour` leaves out trips that end at the station and legs that cross the end of the window.
- Frequency is a strength and travel time is a cost. Use travel time as the shortest-path `weight`.
- Betweenness counts through journeys with free changes, and is comparable only within one connected part. If a mode or operator is missing from the feed, paths are forced through the few places where the remaining ones meet. Name these gaps.

High betweenness does not mean that closing the station does the most harm, because another route may be close by. Close the leading candidates one at a time to measure that:

```python
def journeys(links):
    times = c2g.network_costs(
        stations, graph=(stations, links), weight="travel_time_sec", directed=True
    )
    return times.set_index(["origin", "destination"])["cost"]


normal = journeys(hops)
for station in stations.nlargest(3, "importance").index:
    without = hops[~(hops.index.to_frame() == station).any(axis=1)]
    others = normal[~(normal.index.to_frame() == station).any(axis=1)]
    closed = journeys(without).reindex(others.index)
    name, slower = stations.at[station, "stop_name"], (closed - others).mean() / 60
    print(f"{name}: {closed.isna().mean():.0%} of pairs cut off, others {slower:.1f} min slower")
```

## Single trips and legs

`get_od_pairs` lists every leg of every trip on the chosen dates, for questions about the timetable itself.

```python
legs = c2g.get_od_pairs(c2g.load_gtfs("gtfs.zip"), start_date=date, end_date=date)
print(legs[["trip_id", "orig_stop_id", "dest_stop_id", "departure_ts", "travel_time_sec"]].head())
```

Rows from feeds that define headways (`frequencies.txt`) are templates, so their times are not real departures.

## Shared bikes and scooters (GBFS)

```python
gbfs = c2g.load_gbfs("gbfs")  # folder with station_information.json, station_status.json, ...
print(gbfs.execute("SHOW TABLES").df())
```

Read the tables with `gbfs.execute("SELECT ... FROM station_information").df()`, build points from `lon` and `lat`, and continue with `knn_graph` or `bridge_nodes` to relate docks to streets and stops. GBFS describes current availability and contains no trips.

## Before reporting

1. Name the feed, the date, the time window, and the walking speed.
2. State that times are averages: ride time from the schedule, wait as half the headway, and a fixed boarding time.
3. For a generated feed, list the assumed headway, speed, and service window, and describe the result as a model of the line network. It has not been compared with the operator's timetable.
4. Compare with walking alone over the same streets and thresholds.
5. Check one or two journeys that are familiar or published, such as centre to airport, before trusting the map.
6. `fill_holes=True` also fills lakes, rivers, and land between stations that nobody can reach. Set it to `False` for long limits, or fill small gaps only, and clip water.
