"""Safe YAML parsing for the scripts' in-memory text inputs."""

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
