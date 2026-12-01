# Registry Metadata API Patterns

Verified, bounded, read-only metadata patterns for primary dataset registries. Always send a descriptive `User-Agent`, URL-encode query strings, keep page sizes small during discovery, and verify current schema fields against official documentation.

## 1. Spatial Bounding-Box Conventions

| System / API | Axis Order | Format / Example (Central Texas) |
| --- | --- | --- |
| GeoJSON / STAC `bbox` | `[west, south, east, north]` | `[-99.5, 29.0, -96.5, 31.5]` |
| NASA CMR query `bounding_box` | `west,south,east,north` | `-99.5,29.0,-96.5,31.5` |
| NASA CMR JSON response `boxes[]` | `"south west north east"` (lat/lon first!) | `"29.0 -99.5 31.5 -96.5"` |
| Copernicus CDS `area` | `[north, west, south, east]` | `[31.5, -99.5, 29.0, -96.5]` |

Never assume two APIs share the same axis order. Normalize every spatial bound into `(west, south, east, north)` before evaluating containment or overlap.

## 2. Scholarly & Cross-Disciplinary DOI Registries

### DataCite REST API

- **Endpoint:** `GET https://api.datacite.org/dois`
- **Dataset filter:** `resource-type-id=Dataset` (or `query=types.resourceTypeGeneral:Dataset`)
- **Pagination:** Cursor-based `page[cursor]=1&page[size]=5`
- **Key response paths:**
  - `data[].id` (DOI string)
  - `data[].attributes.titles[].title`
  - `data[].attributes.publisher`, `publicationYear`, `version`, `url`
  - `data[].attributes.rightsList[]` (`rightsIdentifier` SPDX code, `rightsUri`, `rights`)
  - `data[].attributes.geoLocations[]`, `dates[]`, `formats[]`

```bash
curl -G "https://api.datacite.org/dois" \
  --data-urlencode "resource-type-id=Dataset" \
  --data-urlencode "query=precipitation" \
  --data-urlencode "page[size]=5" \
  -H "Accept: application/json"
```

### Zenodo REST API

- **Endpoint:** `GET https://zenodo.org/api/records`
- **Dataset filter:** `q=resource_type.type:dataset AND <terms>`
- **Key response paths:**
  - `hits.hits[].doi` (immutable version DOI — pin this for reproducibility)
  - `hits.hits[].conceptdoi` (all-versions concept DOI — track separately)
  - `hits.hits[].metadata.title`, `publication_date`, `license.id`, `resource_type.type`
  - `hits.hits[].files[]` (file sizes and checksums; inspect before downloading)

### OpenAlex, Harvard Dataverse, and Dryad

- **OpenAlex datasets:** `GET https://api.openalex.org/works?filter=type:dataset&search=<query>&per-page=5` -> `results[].{id,doi,publication_year,open_access}`.
- **Harvard Dataverse:** `GET https://dataverse.harvard.edu/api/search?q=<query>&type=dataset&per_page=5` -> `data.items[].{global_id,name,published_at,url}`.
- **Dryad v2:** `GET https://datadryad.org/api/v2/search?q=<query>&per_page=5` -> `_embedded["stash:datasets"][].{identifier,license,versionNumber}`.

## 3. Earth Observation, Weather & Climate Catalogs

### NASA Earthdata Common Metadata Repository (CMR)

- **Collection search:** `GET https://cmr.earthdata.nasa.gov/search/collections.json` (or `.umm_json` for UMM-C schema)
- **Useful query params:** `keyword`, `has_granules=true`, `temporal=START,END`, `bounding_box=W,S,E,N`, `page_size=5`
- **Pagination / totals:** Response headers `CMR-Hits`, `CMR-Took`, and `CMR-Search-After` (stateless deep paging)
- **Key response paths (`.json`):**
  - `feed.entry[].id` (CMR `concept_id`, e.g., `C2179081499-GES_DISC`), `short_name`, `version_id`
  - `feed.entry[].time_start`, optional `time_end` (omitted when collection is ongoing)
  - `feed.entry[].boxes[]` (space-delimited `"south west north east"` strings)
- **Access boundary:** Collection/granule metadata search is public without authentication; downloading actual granules frequently requires a free NASA Earthdata Login token (`earthaccess` or authorized `.netrc`).

### STAC APIs (Earth Search & Microsoft Planetary Computer)

- **Earth Search (AWS):** `https://earth-search.aws.element84.com/v1`
- **Planetary Computer (Azure):** `https://planetarycomputer.microsoft.com/api/stac/v1`
- **Collection inspection:** `GET /collections/<collection_id>` -> inspect `id`, `license`, `links` (`rel: "license"`), `extent.spatial.bbox`, and `extent.temporal.interval` (`null` end date indicates an ongoing collection).
- **Bounded item search:** `POST /search` with JSON body `{"collections": [...], "bbox": [W, S, E, N], "datetime": "START/END", "limit": 5}`.
- **Access & cost traps:**
  - Collections marked `license: "proprietary"` require opening the linked license document before assuming redistribution rights.
  - Planetary Computer asset URLs require short-lived SAS token signing (for example via `planetary_computer.sign_inplace`).
  - Public AWS S3 STAC assets (such as USGS Landsat Collection 2 on S3) may sit in **requester-pays** buckets (`x-amz-request-payer: requester`); never switch to requester-pays without explicit user approval.

### Copernicus Climate Data Store (CDS)

- **Catalog & ERA5:** `https://cds.climate.copernicus.eu/` (datasets such as `reanalysis-era5-single-levels`, `reanalysis-era5-pressure-levels`, `reanalysis-era5-land`)
- **Prerequisites:** Free CDS account, personal access token stored in user-only `.cdsapirc` outside version control, and manual one-time acceptance of each dataset's Terms of Use in the web UI before programmatic `cdsapi` retrieval.
- **Spatial box caveat:** CDS `area` parameter uses `[north, west, south, east]`.

## 4. Biodiversity, Government, Economics & ML Catalogs

- **GBIF Registry API:** `GET https://api.gbif.org/v1/dataset/search?q=<query>&type=OCCURRENCE&limit=5`
  - `results[].{key,doi,type,license}` and `endOfRecords`. Note `license` often holds full legalcode URLs (e.g., `http://creativecommons.org/licenses/by-nc/4.0/legalcode`) — screen carefully when commercial or unrestricted reuse is required.
- **CKAN Action API v3 (active portals):** e.g., Open Government Canada `GET https://open.canada.ca/data/api/3/action/package_search?q=<query>&rows=5` -> `result.results[].{id,title,license_id,resources}` (`resources[].{format,url}`).
- **EU Open Data Portal:** `GET https://data.europa.eu/api/hub/search/search?q=<query>&filter=dataset&limit=5` -> `result.results[].{id,title}`.
- **US Data.gov endpoint migration warning:** Legacy `https://catalog.data.gov/api/3/action/package_search` returns `404 Not Found`. Consult [resources.data.gov](https://resources.data.gov/) for current US Data.gov v4 catalog endpoints and `api.data.gov` key requirements (pass keys via `X-Api-Key` headers rather than tracked files or shared logs).
- **World Bank Indicators API:** `GET https://api.worldbank.org/v2/indicator?format=json&per_page=5` returns a two-element JSON array `[pagination_meta, indicator_items]`.
- **Hugging Face Hub Datasets API:** `GET https://huggingface.co/api/datasets?search=<query>&limit=5` -> `id`, `sha` (pin this commit hash), `gated`, and `tags` (look for `license:*` and `size_categories:*`).

## 5. Safe Metadata Probe Helper (Python Stdlib)

Use explicit timeouts, URL parameter encoding, and bounded payloads when probing public metadata APIs:

```python
import json
from urllib.parse import urlencode
from urllib.request import Request, urlopen


def fetch_json_metadata(base_url, params, user_agent="research-dataset-discovery/1.0"):
    query = urlencode(params)
    url = f"{base_url}?{query}" if query else base_url
    request = Request(
        url,
        headers={
            "Accept": "application/json",
            "User-Agent": user_agent,
        },
    )
    with urlopen(request, timeout=15) as response:
        return json.loads(response.read().decode("utf-8"))
```

Never place secret credentials in URL query parameters or source files, and never disable TLS certificate verification.
