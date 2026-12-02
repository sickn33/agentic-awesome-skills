# Verify Dataset Metadata Normalization, Bounding-Box Conversions, and Contract Evaluation

This self-contained Python `pytest` module validates five core discovery invariants completely offline in memory without network requests or external files:

1. Bounding-box axis conversions between STAC/GeoJSON (`[W, S, E, N]`), NASA CMR JSON responses (`"S W N E"`), and Copernicus CDS `area` (`[N, W, S, E]`), plus explicit rejection of invalid or antimeridian-crossing bounds.
2. Metadata normalization across Zenodo, DataCite, NASA CMR, STAC, and GBIF. Publication metadata alone leaves temporal coverage unverified. Typed source intervals and confirmed ongoing collections supply coverage bounds.
3. Dataset contract evaluation accepting an ongoing gridded reanalysis candidate (`ERA5`-style) for a 2010–2024 central Texas study while rejecting an operational NWP forecast archive (`HRRR`-style) for both `measurement_class_mismatch` and `temporal_coverage_gap`.
4. License and requester-pays guards. Creative Commons and SPDX URLs require exact official hosts. Unrelated license URLs remain unverified.
5. Spatial containment handling across multi-box collections and partial-overlap rejections.

## Run the tests

Save the Python block below as `test_dataset_discovery.py` in a temporary directory and run `pytest -v test_dataset_discovery.py`. Requires Python 3.11+ and `pytest`.

The example accepts one explicit coverage interval per record. Date-only bounds use the first and last instants of their UTC days for date-range comparisons. Partial, ambiguous, or missing intervals remain unverified for a contract that requires both bounds. Observation cadence and gaps still require provider evidence.

```python
from dataclasses import dataclass
from datetime import date, datetime, time, timezone
import math
import re
from typing import Any
from urllib.parse import urlsplit

import pytest


@dataclass(frozen=True)
class BBox:
    west: float
    south: float
    east: float
    north: float

    def __post_init__(self) -> None:
        coords = (self.west, self.south, self.east, self.north)
        if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in coords):
            raise ValueError(f"non-finite bbox coordinate: {coords}")
        if not (-180.0 <= self.west <= self.east <= 180.0):
            raise ValueError(
                f"longitude bounds must satisfy -180 <= west <= east <= 180; got ({self.west}, {self.east})"
            )
        if not (-90.0 <= self.south <= self.north <= 90.0):
            raise ValueError(
                f"latitude bounds must satisfy -90 <= south <= north <= 90; got ({self.south}, {self.north})"
            )

    def contains(self, other: "BBox") -> bool:
        return (
            self.west <= other.west
            and self.east >= other.east
            and self.south <= other.south
            and self.north >= other.north
        )

    def overlaps(self, other: "BBox") -> bool:
        return not (
            self.east < other.west
            or self.west > other.east
            or self.north < other.south
            or self.south > other.north
        )


def parse_cmr_box(box_str: str) -> BBox:
    """Parse NASA CMR JSON response box string: 'south west north east'."""
    parts = box_str.strip().split()
    if len(parts) != 4:
        raise ValueError(f"expected 4 coordinates in CMR box, got: {box_str!r}")
    south, west, north, east = (float(p) for p in parts)
    return BBox(west=west, south=south, east=east, north=north)


def to_stac_bbox(bbox: BBox) -> list[float]:
    return [bbox.west, bbox.south, bbox.east, bbox.north]


def to_cds_area(bbox: BBox) -> list[float]:
    return [bbox.north, bbox.west, bbox.south, bbox.east]


def parse_iso_utc(value: str | None) -> datetime | None:
    if value is None or not str(value).strip():
        return None
    parsed = datetime.fromisoformat(str(value).strip())
    if parsed.tzinfo is None or parsed.utcoffset() is None:
        raise ValueError(f"timestamp must be timezone-aware UTC/ISO-8601: {value!r}")
    return parsed.astimezone(timezone.utc)


def parse_coverage_bound(value: str | None, *, end_of_day: bool = False) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
            boundary = time.max if end_of_day else time.min
            return datetime.combine(date.fromisoformat(value), boundary, tzinfo=timezone.utc)
        return parse_iso_utc(value)
    except ValueError:
        return None


def coverage_bounds(
    start: str | None, end: str | None
) -> tuple[datetime | None, datetime | None]:
    lower = parse_coverage_bound(start)
    upper = parse_coverage_bound(end, end_of_day=True)
    if lower is not None and upper is not None and lower > upper:
        return None, None
    return lower, upper


def parse_coverage_interval(value: str | None) -> tuple[datetime | None, datetime | None]:
    if not isinstance(value, str):
        return None, None
    start, separator, end = value.partition("/")
    return coverage_bounds(start, end if separator else start)


_CC_PAGE_SUFFIX = r"(?:/(?:deed|legalcode)(?:\.[a-z0-9_-]+)?)?/?"
_CC_LICENSE_PATH = re.compile(
    r"/licenses/(by(?:-nc)?(?:-sa|-nd)?)/(\d+\.\d+)" + _CC_PAGE_SUFFIX,
    re.IGNORECASE,
)
_CC_ZERO_PATH = re.compile(r"/publicdomain/zero/1\.0" + _CC_PAGE_SUFFIX, re.IGNORECASE)
_SPDX_PATH = re.compile(r"/licenses/([a-z0-9.-]+?)(?:\.html)?/?", re.IGNORECASE)


def normalize_license(raw: str | None) -> str | None:
    if raw is None:
        return None
    text = raw.strip()
    if not text:
        return None
    try:
        url = urlsplit(text)
    except ValueError:
        return None
    if not url.scheme and not url.netloc:
        return text.lower()
    ports = {"http": 80, "https": 443}
    host = url.hostname
    if url.scheme not in ports or url.netloc.lower() not in (host, f"{host}:{ports[url.scheme]}"):
        return None
    if host == "creativecommons.org":
        if _CC_ZERO_PATH.fullmatch(url.path):
            return "cc0-1.0"
        match = _CC_LICENSE_PATH.fullmatch(url.path)
        if match:
            family, version = match.groups()
            return f"cc-{family.lower()}-{version}"
    if host == "spdx.org":
        match = _SPDX_PATH.fullmatch(url.path)
        if match:
            return match.group(1).lower()
    return None


@dataclass(frozen=True)
class DatasetCandidate:
    registry: str
    persistent_id: str
    concept_id: str | None
    title: str
    measurement_class: str
    bboxes: tuple[BBox, ...]
    time_start: datetime | None
    time_end: datetime | None
    ongoing: bool
    license_id: str | None
    license_requires_review: bool = False
    requester_pays: bool = False
    access_tier: str = "open"


def normalize_zenodo(
    hit: dict[str, Any],
    *,
    measurement_class: str = "curated_archive",
    bboxes: tuple[BBox, ...] = (),
) -> DatasetCandidate:
    meta = hit.get("metadata") or {}
    collected = []
    for entry in meta.get("dates") or []:
        date_type = entry.get("type")
        if date_type == "Collected":
            collected.append(coverage_bounds(entry.get("start"), entry.get("end")))
        elif isinstance(date_type, dict) and date_type.get("id") == "collected":
            collected.append(parse_coverage_interval(entry.get("date")))
    time_start, time_end = collected[0] if len(collected) == 1 else (None, None)
    lic_raw = (meta.get("license") or {}).get("id")
    return DatasetCandidate(
        registry="zenodo",
        persistent_id=str(hit["doi"]),
        concept_id=hit.get("conceptdoi"),
        title=str(meta.get("title") or ""),
        measurement_class=measurement_class,
        bboxes=bboxes,
        time_start=time_start,
        time_end=time_end,
        ongoing=False,
        license_id=normalize_license(lic_raw),
    )


def normalize_datacite(
    item: dict[str, Any],
    *,
    measurement_class: str = "curated_archive",
    bboxes: tuple[BBox, ...] = (),
) -> DatasetCandidate:
    attrs = item.get("attributes") or {}
    titles = attrs.get("titles") or []
    title = str(titles[0].get("title") or "") if titles else ""
    rights = attrs.get("rightsList") or []
    lic_raw = None
    if rights:
        lic_raw = rights[0].get("rightsIdentifier") or rights[0].get("rightsUri")
    coverage = [
        parse_coverage_interval(entry.get("date"))
        for entry in attrs.get("dates") or []
        if entry.get("dateType") == "Coverage"
    ]
    time_start, time_end = coverage[0] if len(coverage) == 1 else (None, None)
    return DatasetCandidate(
        registry="datacite",
        persistent_id=str(item["id"]),
        concept_id=None,
        title=title,
        measurement_class=measurement_class,
        bboxes=bboxes,
        time_start=time_start,
        time_end=time_end,
        ongoing=False,
        license_id=normalize_license(lic_raw),
    )


def normalize_cmr(
    entry: dict[str, Any],
    *,
    measurement_class: str = "remote_sensing",
    license_id: str | None = None,
    ongoing: bool = False,
    requester_pays: bool = False,
    access_tier: str = "free_account",
) -> DatasetCandidate:
    """Set ongoing only when UMM-C confirms EndsAtPresentFlag."""
    version = entry.get("version_id")
    concept_id = str(entry["id"])
    persistent_id = f"{concept_id}@v{version}" if version else concept_id
    boxes = tuple(parse_cmr_box(raw) for raw in (entry.get("boxes") or []))
    time_start = parse_iso_utc(entry.get("time_start"))
    time_end = parse_iso_utc(entry.get("time_end"))
    return DatasetCandidate(
        registry="nasa_cmr",
        persistent_id=persistent_id,
        concept_id=concept_id,
        title=str(entry.get("title") or entry.get("short_name") or concept_id),
        measurement_class=measurement_class,
        bboxes=boxes,
        time_start=time_start,
        time_end=time_end,
        ongoing=ongoing and time_start is not None and time_end is None,
        license_id=normalize_license(license_id),
        license_requires_review=license_id is None,
        requester_pays=requester_pays,
        access_tier=access_tier,
    )


def normalize_stac(
    collection: dict[str, Any],
    *,
    measurement_class: str = "remote_sensing",
    requester_pays: bool = False,
    access_tier: str = "open",
) -> DatasetCandidate:
    extent = collection.get("extent") or {}
    spatial_boxes = (extent.get("spatial") or {}).get("bbox") or []
    bboxes = tuple(
        BBox(float(b[0]), float(b[1]), float(b[2]), float(b[3]))
        for b in spatial_boxes
        if len(b) >= 4
    )
    intervals = (extent.get("temporal") or {}).get("interval") or []
    time_start = parse_iso_utc(intervals[0][0]) if intervals else None
    time_end = parse_iso_utc(intervals[0][1]) if intervals else None
    lic = normalize_license(collection.get("license"))
    return DatasetCandidate(
        registry="stac",
        persistent_id=str(collection["id"]),
        concept_id=str(collection["id"]),
        title=str(collection.get("title") or collection["id"]),
        measurement_class=measurement_class,
        bboxes=bboxes,
        time_start=time_start,
        time_end=time_end,
        ongoing=time_start is not None and time_end is None,
        license_id=lic,
        license_requires_review=(lic == "proprietary"),
        requester_pays=requester_pays,
        access_tier=access_tier,
    )


def normalize_gbif(
    result: dict[str, Any],
    *,
    measurement_class: str = "in_situ",
    bboxes: tuple[BBox, ...] = (),
) -> DatasetCandidate:
    key = str(result["key"])
    persistent_id = str(result.get("doi") or key)
    return DatasetCandidate(
        registry="gbif",
        persistent_id=persistent_id,
        concept_id=key,
        title=str(result.get("title") or key),
        measurement_class=measurement_class,
        bboxes=bboxes,
        time_start=None,
        time_end=None,
        ongoing=False,
        license_id=normalize_license(result.get("license")),
    )


@dataclass(frozen=True)
class DatasetContract:
    target_bbox: BBox
    start_utc: datetime
    end_utc: datetime
    allowed_classes: frozenset[str]
    allowed_licenses: frozenset[str]
    allow_requester_pays: bool = False
    require_full_spatial_containment: bool = True


@dataclass(frozen=True)
class EvaluationResult:
    accepted: bool
    reasons: tuple[str, ...]


def evaluate_candidate(
    candidate: DatasetCandidate,
    contract: DatasetContract,
    *,
    reference_now_utc: datetime,
) -> EvaluationResult:
    if reference_now_utc.tzinfo is None or reference_now_utc.utcoffset() is None:
        raise ValueError("reference_now_utc must be timezone-aware")

    reasons: list[str] = []

    if candidate.measurement_class not in contract.allowed_classes:
        reasons.append("measurement_class_mismatch")

    if not candidate.bboxes:
        reasons.append("spatial_coverage_unverified")
    elif contract.require_full_spatial_containment:
        if not any(box.contains(contract.target_bbox) for box in candidate.bboxes):
            reasons.append("spatial_coverage_gap")
    else:
        if not any(box.overlaps(contract.target_bbox) for box in candidate.bboxes):
            reasons.append("spatial_coverage_gap")

    effective_end = (
        reference_now_utc
        if (candidate.ongoing and candidate.time_end is None)
        else candidate.time_end
    )
    if candidate.time_start is None or effective_end is None:
        reasons.append("temporal_coverage_unverified")
    elif candidate.time_start > contract.start_utc or effective_end < contract.end_utc:
        reasons.append("temporal_coverage_gap")

    if candidate.license_requires_review and candidate.license_id not in contract.allowed_licenses:
        reasons.append("license_requires_review")
    elif candidate.license_id is None:
        reasons.append("license_unverified")
    elif candidate.license_id not in contract.allowed_licenses:
        reasons.append("license_disallowed")

    if candidate.requester_pays and not contract.allow_requester_pays:
        reasons.append("requester_pays_disallowed")

    return EvaluationResult(accepted=not reasons, reasons=tuple(reasons))


def test_bbox_axis_conversions_and_validation() -> None:
    texas = BBox(west=-99.5, south=29.0, east=-96.5, north=31.5)
    assert to_stac_bbox(texas) == [-99.5, 29.0, -96.5, 31.5]
    assert to_cds_area(texas) == [31.5, -99.5, 29.0, -96.5]

    cmr_box = parse_cmr_box("-70 -180 70 180")
    assert cmr_box == BBox(west=-180.0, south=-70.0, east=180.0, north=70.0)
    assert cmr_box.contains(texas)

    # Reject swapped lat/lon or antimeridian-crossing west > east
    with pytest.raises(ValueError, match="latitude"):
        BBox(west=-99.5, south=35.0, east=-96.5, north=31.5)
    with pytest.raises(ValueError, match="longitude"):
        BBox(west=170.0, south=-10.0, east=-170.0, north=10.0)


def test_normalize_datacite_zenodo_cmr_stac_and_gbif() -> None:
    zenodo_cand = normalize_zenodo(
        {
            "doi": "10.5281/zenodo.3252208",
            "conceptdoi": "10.5281/zenodo.3252207",
            "metadata": {
                "title": "Sample Catchment Precipitation Series",
                "publication_date": "2022-05-01",
                "dates": [{"type": "Collected", "start": "2018-01-01", "end": "2020-12-31"}],
                "license": {"id": "CC-BY-4.0"},
            },
        }
    )
    assert zenodo_cand.persistent_id == "10.5281/zenodo.3252208"
    assert zenodo_cand.concept_id == "10.5281/zenodo.3252207"
    assert zenodo_cand.license_id == "cc-by-4.0"
    assert zenodo_cand.time_start == datetime(2018, 1, 1, tzinfo=timezone.utc)
    assert zenodo_cand.time_end == datetime.combine(date(2020, 12, 31), time.max, tzinfo=timezone.utc)

    datacite_cand = normalize_datacite(
        {
            "id": "10.48597/q7zf-2p9k",
            "attributes": {
                "titles": [{"title": "Urban Gauge Archive"}],
                "publicationYear": 2024,
                "dates": [{"dateType": "Coverage", "date": "2019-01-01/2021-12-31"}],
                "rightsList": [{"rightsUri": "https://creativecommons.org/publicdomain/zero/1.0/"}],
            },
        }
    )
    assert datacite_cand.persistent_id == "10.48597/q7zf-2p9k"
    assert datacite_cand.license_id == "cc0-1.0"
    assert datacite_cand.time_start == datetime(2019, 1, 1, tzinfo=timezone.utc)
    assert datacite_cand.time_end == datetime.combine(date(2021, 12, 31), time.max, tzinfo=timezone.utc)

    cmr_cand = normalize_cmr(
        {
            "id": "C2179081499-GES_DISC",
            "version_id": "07",
            "short_name": "GPM_2ADPR",
            "time_start": "2014-03-08T00:00:00.000Z",
            "boxes": ["-70 -180 70 180"],
        },
        ongoing=True,
    )
    assert cmr_cand.persistent_id == "C2179081499-GES_DISC@v07"
    assert cmr_cand.ongoing is True
    assert cmr_cand.bboxes == (BBox(west=-180.0, south=-70.0, east=180.0, north=70.0),)

    stac_cand = normalize_stac(
        {
            "id": "era5-pds",
            "license": "proprietary",
            "extent": {
                "spatial": {"bbox": [[-180, -90, 180, 90]]},
                "temporal": {"interval": [["1979-01-01T00:00:00Z", None]]},
            },
        },
        measurement_class="reanalysis",
    )
    assert stac_cand.ongoing is True
    assert stac_cand.license_requires_review is True
    assert stac_cand.bboxes == (BBox(west=-180.0, south=-90.0, east=180.0, north=90.0),)

    gbif_cand = normalize_gbif(
        {
            "key": "1d0212a5-5c5e-4696-8114-f39b2b35de5f",
            "doi": "10.15468/997k96",
            "title": "Regional Bird Survey",
            "license": "http://creativecommons.org/licenses/by-nc/4.0/legalcode",
        }
    )
    assert gbif_cand.license_id == "cc-by-nc-4.0"


@pytest.mark.parametrize(
    ("normalizer", "record"),
    [
        pytest.param(
            normalize_datacite,
            {
                "id": "10.1234/datacite-fixture",
                "attributes": {
                    "publicationYear": 2024,
                    "dates": [{"dateType": "Issued", "date": "2024-01-01"}],
                    "rightsList": [{"rightsIdentifier": "CC-BY-4.0"}],
                },
            },
            id="datacite-publication-year",
        ),
        pytest.param(
            normalize_zenodo,
            {
                "doi": "10.1234/zenodo-fixture",
                "metadata": {"publication_date": "2024-01-01", "license": {"id": "CC-BY-4.0"}},
            },
            id="zenodo-publication-date",
        ),
    ],
)
def test_publication_only_records_leave_temporal_coverage_unverified(normalizer, record) -> None:
    target = BBox(west=-99.5, south=29.0, east=-96.5, north=31.5)
    publication_day = datetime(2024, 1, 1, tzinfo=timezone.utc)
    contract = DatasetContract(
        target_bbox=target,
        start_utc=publication_day,
        end_utc=publication_day,
        allowed_classes=frozenset({"curated_archive"}),
        allowed_licenses=frozenset({"cc-by-4.0"}),
    )
    candidate = normalizer(record, bboxes=(target,))
    assert (candidate.time_start, candidate.time_end, candidate.ongoing) == (None, None, False)
    assert evaluate_candidate(candidate, contract, reference_now_utc=publication_day) == (
        EvaluationResult(accepted=False, reasons=("temporal_coverage_unverified",))
    )


def test_zenodo_invenio_collection_dates() -> None:
    record = {
        "doi": "10.1234/zenodo-fixture",
        "metadata": {
            "publication_date": "2024-01-01",
            "dates": [{"type": {"id": "collected"}, "date": "2018-01-01/2018-12-31"}],
        },
    }
    candidate = normalize_zenodo(record)
    assert candidate.time_start == datetime(2018, 1, 1, tzinfo=timezone.utc)
    assert candidate.time_end == datetime.combine(date(2018, 12, 31), time.max, tzinfo=timezone.utc)
    assert candidate.ongoing is False


def test_cmr_missing_end_is_unverified_without_ongoing_confirmation() -> None:
    candidate = normalize_cmr(
        {"id": "C1000-TEST", "time_start": "2018-01-01T00:00:00Z"}
    )
    assert candidate.time_start == datetime(2018, 1, 1, tzinfo=timezone.utc)
    assert candidate.time_end is None
    assert candidate.ongoing is False


@pytest.mark.parametrize(
    "url",
    [
        "https://publisher.example/licenses/creativecommons.org/licenses/by/4.0/",
        "https://publisher.example/reference/spdx.org/licenses/MIT.html",
    ],
    ids=["unrelated-creative-commons-host", "unrelated-spdx-host"],
)
def test_license_urls_require_official_hosts(url: str) -> None:
    assert normalize_license(url) is None


def test_spdx_url_normalizes_to_license_identifier() -> None:
    assert normalize_license("https://spdx.org/licenses/MIT.html") == "mit"


def test_evaluate_contract_accepts_reanalysis_and_rejects_nwp_gap() -> None:
    ref_now = datetime(2026, 12, 1, tzinfo=timezone.utc)
    contract = DatasetContract(
        target_bbox=BBox(west=-99.5, south=29.0, east=-96.5, north=31.5),
        start_utc=datetime(2010, 1, 1, tzinfo=timezone.utc),
        end_utc=datetime(2024, 12, 31, 23, 59, 59, tzinfo=timezone.utc),
        allowed_classes=frozenset({"reanalysis"}),
        allowed_licenses=frozenset({"cc-by-4.0", "cc0-1.0", "copernicus-era5-reviewed"}),
        allow_requester_pays=False,
    )

    era5_cand = DatasetCandidate(
        registry="copernicus_cds",
        persistent_id="reanalysis-era5-single-levels",
        concept_id=None,
        title="ERA5 hourly data on single levels",
        measurement_class="reanalysis",
        bboxes=(BBox(west=-180.0, south=-90.0, east=180.0, north=90.0),),
        time_start=datetime(1940, 1, 1, tzinfo=timezone.utc),
        time_end=None,
        ongoing=True,
        license_id="copernicus-era5-reviewed",
        access_tier="free_account",
    )
    era5_eval = evaluate_candidate(era5_cand, contract, reference_now_utc=ref_now)
    assert era5_eval.accepted is True
    assert era5_eval.reasons == ()

    hrrr_cand = DatasetCandidate(
        registry="aws_open_data",
        persistent_id="noaa-hrrr-bdp-pds",
        concept_id=None,
        title="NOAA HRRR Operational NWP Archive",
        measurement_class="nwp_forecast",
        bboxes=(BBox(west=-134.1, south=21.1, east=-60.9, north=52.6),),
        time_start=datetime(2014, 7, 30, tzinfo=timezone.utc),
        time_end=None,
        ongoing=True,
        license_id="cc0-1.0",
    )
    hrrr_eval = evaluate_candidate(hrrr_cand, contract, reference_now_utc=ref_now)
    assert hrrr_eval.accepted is False
    assert set(hrrr_eval.reasons) == {"measurement_class_mismatch", "temporal_coverage_gap"}


def test_rejects_noncommercial_missing_license_and_requester_pays() -> None:
    ref_now = datetime(2026, 12, 1, tzinfo=timezone.utc)
    contract = DatasetContract(
        target_bbox=BBox(west=-99.5, south=29.0, east=-96.5, north=31.5),
        start_utc=datetime(2020, 1, 1, tzinfo=timezone.utc),
        end_utc=datetime(2024, 1, 1, tzinfo=timezone.utc),
        allowed_classes=frozenset({"remote_sensing", "in_situ"}),
        allowed_licenses=frozenset({"cc-by-4.0", "cc0-1.0"}),
        allow_requester_pays=False,
    )

    base_kwargs: dict[str, Any] = {
        "registry": "stac",
        "persistent_id": "sample-collection",
        "concept_id": "sample-collection",
        "title": "Sample Collection",
        "measurement_class": "remote_sensing",
        "bboxes": (BBox(west=-105.0, south=25.0, east=-90.0, north=35.0),),
        "time_start": datetime(2019, 1, 1, tzinfo=timezone.utc),
        "time_end": datetime(2025, 1, 1, tzinfo=timezone.utc),
        "ongoing": False,
    }

    nc_res = evaluate_candidate(
        DatasetCandidate(**base_kwargs, license_id="cc-by-nc-4.0"),
        contract,
        reference_now_utc=ref_now,
    )
    assert nc_res.reasons == ("license_disallowed",)

    missing_res = evaluate_candidate(
        DatasetCandidate(**base_kwargs, license_id=None),
        contract,
        reference_now_utc=ref_now,
    )
    assert missing_res.reasons == ("license_unverified",)

    prop_res = evaluate_candidate(
        DatasetCandidate(**base_kwargs, license_id="proprietary", license_requires_review=True),
        contract,
        reference_now_utc=ref_now,
    )
    assert prop_res.reasons == ("license_requires_review",)

    rp_res = evaluate_candidate(
        DatasetCandidate(**base_kwargs, license_id="cc0-1.0", requester_pays=True),
        contract,
        reference_now_utc=ref_now,
    )
    assert rp_res.reasons == ("requester_pays_disallowed",)


def test_spatial_containment_handles_multi_box_and_partial_overlap() -> None:
    ref_now = datetime(2026, 12, 1, tzinfo=timezone.utc)
    target = BBox(west=-99.5, south=29.0, east=-96.5, north=31.5)
    contract = DatasetContract(
        target_bbox=target,
        start_utc=datetime(2020, 1, 1, tzinfo=timezone.utc),
        end_utc=datetime(2023, 12, 31, tzinfo=timezone.utc),
        allowed_classes=frozenset({"remote_sensing"}),
        allowed_licenses=frozenset({"cc-by-4.0"}),
        require_full_spatial_containment=True,
    )

    multi_tile = normalize_cmr(
        {
            "id": "C1000-TEST",
            "version_id": "1",
            "time_start": "2018-01-01T00:00:00Z",
            "time_end": "2024-01-01T00:00:00Z",
            "boxes": ["10 -120 20 -110", "28 -101 33 -95"],
        },
        license_id="cc-by-4.0",
    )
    assert evaluate_candidate(multi_tile, contract, reference_now_utc=ref_now).accepted is True

    partial_tile = normalize_cmr(
        {
            "id": "C1001-TEST",
            "version_id": "1",
            "time_start": "2018-01-01T00:00:00Z",
            "time_end": "2024-01-01T00:00:00Z",
            "boxes": ["29.0 -99.5 31.5 -98.0"],
        },
        license_id="cc-by-4.0",
    )
    partial_eval = evaluate_candidate(partial_tile, contract, reference_now_utc=ref_now)
    assert partial_eval.accepted is False
    assert partial_eval.reasons == ("spatial_coverage_gap",)
```

Expect the tests to pass offline. When applying this logic to real discovery results, retain both the raw catalog response metadata and UTC retrieval timestamp alongside normalized fields.
