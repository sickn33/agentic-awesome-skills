# Verify Geospatial CRS Reprojection, Geometry Repair, and Raster Alignment

This self-contained Python `pytest` file exercises three common geospatial pitfalls in memory without external files or network access:

1. Computing `.area` on a geographic CRS (`EPSG:4326`) emits a warning and returns square degrees rather than square meters, whereas reprojecting to `EPSG:32610` returns the exact 1.0 km² area.
2. `shapely.make_valid` repairs a self-intersecting bowtie polygon while preserving both triangles (`500,000 m²`).
3. Sampling an in-memory `EPSG:32610` GeoTIFF requires aligning a `EPSG:4326` query geometry to `src.crs` before calling `src.sample(...)`.

## Run the test

Save this file as `test_geospatial_patterns.py` in a scratch directory and run `pytest -v test_geospatial_patterns.py`. Requires Python 3.11+, `geopandas`, `shapely`, `pyproj`, `rasterio`, `numpy`, and `pytest`.

```python
import geopandas as gpd
import numpy as np
import pytest
from rasterio.io import MemoryFile
from rasterio.transform import from_origin
from shapely import make_valid
from shapely.geometry import Polygon, box


def test_geographic_vs_projected_area_and_crs_alignment():
    # Exact 1 km x 1 km square in UTM Zone 10N (meters), converted to WGS84 lon/lat
    utm_box = gpd.GeoDataFrame(
        {"site": ["A"]},
        geometry=[box(500_000, 4_180_000, 501_000, 4_181_000)],
        crs="EPSG:32610",
    )
    wgs84_box = utm_box.to_crs("EPSG:4326")

    # Pitfall: computing area in EPSG:4326 warns and produces square degrees
    with pytest.warns(UserWarning, match="geographic CRS"):
        deg_area = float(wgs84_box.geometry.area.iloc[0])
    assert deg_area < 0.001

    # Fix: reproject to an appropriate projected CRS before measuring area
    area_km2 = float(wgs84_box.to_crs("EPSG:32610").geometry.area.iloc[0]) / 1e6
    assert abs(area_km2 - 1.0) < 1e-6


def test_make_valid_repairs_self_intersecting_polygon_and_aligns_with_raster():
    bowtie = Polygon(
        [
            (500_000, 4_180_000),
            (501_000, 4_181_000),
            (501_000, 4_180_000),
            (500_000, 4_181_000),
        ]
    )
    assert not bowtie.is_valid
    repaired = make_valid(bowtie)
    assert repaired.is_valid
    assert abs(repaired.area - 500_000.0) < 1e-3

    # Build an in-memory GeoTIFF in EPSG:32610 and align a WGS84 query geometry before sampling
    data = np.full((1, 10, 10), 42.0, dtype="float32")
    transform = from_origin(500_000, 4_181_000, 100.0, 100.0)
    with MemoryFile() as memfile:
        with memfile.open(
            driver="GTiff",
            height=10,
            width=10,
            count=1,
            dtype="float32",
            crs="EPSG:32610",
            transform=transform,
        ) as dst:
            dst.write(data)
        with memfile.open() as src:
            query_wgs84 = gpd.GeoDataFrame(geometry=[repaired], crs="EPSG:32610").to_crs("EPSG:4326")
            assert query_wgs84.crs != src.crs
            aligned = query_wgs84.to_crs(src.crs)
            cx, cy = aligned.geometry.iloc[0].centroid.coords[0]
            sample = next(src.sample([(cx, cy)]))[0]
            assert float(sample) == 42.0
```

Expect both tests to pass. When working with real imagery, also verify `src.nodata` masking, axis ordering, and resampling method (`nearest` for categorical labels vs `bilinear`/`cubic` for continuous fields).
