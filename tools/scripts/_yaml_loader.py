"""Safe YAML parsing for the scripts' in-memory text inputs."""

from collections.abc import Mapping
from datetime import date, datetime

import yaml


def safe_load(text: str):
    # LibYAML accepts tabs as token separators where SafeLoader rejects them.
    if hasattr(yaml, "CSafeLoader") and "\t" not in text:
        try:
            return yaml.load(text, Loader=yaml.CSafeLoader)
        except yaml.YAMLError:
            # Preserve SafeLoader's acceptance rules, source snippets and marks.
            pass
    return yaml.load(text, Loader=yaml.SafeLoader)


def normalize_yaml_value(value):
    if isinstance(value, Mapping):
        return {key: normalize_yaml_value(val) for key, val in value.items()}
    if isinstance(value, list):
        return [normalize_yaml_value(item) for item in value]
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    return value
