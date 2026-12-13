# blender-meshy-3d

## Technical Guidelines

The helper requests GLB for all operations. Pass a public URL or a supported base64 data URI for an image. Put the front view first for multi-image generation (one to four views of the same object).

| Operation | Create route | Example `params` |
|-----------|--------------|------------------|
| `text-to-3d` | `POST /openapi/v2/text-to-3d` | `{"prompt": "A wooden crate with iron corners", "should_texture": False}` |
| `image-to-3d` | `POST /openapi/v1/image-to-3d` | `{"image_url": front_url}` |
| `multi-image-to-3d` | `POST /openapi/v1/multi-image-to-3d` | `{"image_urls": [front_url, side_url]}` |
| `retexture` | `POST /openapi/v2/retexture` | `{"input_task_id": task_id, "texture_prompt": "Worn copper"}` |

For Retexture, pass one source (`input_task_id` or `model_url`) and one texture input (`texture_prompt`, `texture_image_url`, or `multiview_image_urls`). Geometry generation uses `ai_model: "latest"`; `meshy-7` remains supported for texturing. Retexture v2 requires an explicit `texture_model`, not `latest`. For new Text-to-3D tasks, use `should_texture` rather than legacy preview/refine modes.

```python
import json
import os
import shutil
import struct
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen

API = "https://api.meshy.ai"
USER_AGENT = "blender-skills/1.3.0"
VERSIONS = {"text-to-3d": "v2", "image-to-3d": "v1",
            "multi-image-to-3d": "v1", "retexture": "v2"}


def meshy_json(path, payload=None):
    key = os.environ.get("MESHY_API_KEY")
    if not key:
        raise RuntimeError("Set MESHY_API_KEY in the environment first.")
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    request = Request(API + path, data=data, headers={"User-Agent": USER_AGENT})
    request.add_unredirected_header("Authorization", f"Bearer {key}")
    if data is not None:
        request.add_header("Content-Type", "application/json")
    try:
        with urlopen(request, timeout=30) as response:
            return json.load(response)
    except HTTPError as error:
        raise RuntimeError(f"Meshy {request.get_method()} {path}: HTTP {error.code}") from None


def download_glb(url, output):
    if urlsplit(url).scheme != "https":
        raise RuntimeError("Expected an HTTPS GLB download URL.")
    request = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(request, timeout=120) as response:
        header = response.read(12)
        if len(header) != 12 or header[:4] != b"glTF":
            raise RuntimeError("Meshy download is not a GLB.")
        version, size = struct.unpack("<II", header[4:])
        if version != 2 or size <= 12:
            raise RuntimeError("Expected a non-empty GLB v2 file.")
        with output.open("xb") as file:
            try:
                file.write(header)
                shutil.copyfileobj(response, file)
                if file.tell() != size:
                    raise RuntimeError("Meshy GLB download size does not match its header.")
            except Exception:
                file.close()
                output.unlink()
                raise


def create_meshy_asset(operation, params, output_path):
    version = VERSIONS[operation]
    path = f"/openapi/{version}/{operation}"
    output = Path(output_path).expanduser().resolve()
    if output.suffix.lower() != ".glb" or output.exists() or not output.parent.is_dir():
        raise ValueError("Choose an unused .glb path in an existing directory.")

    payload = {**params, "target_formats": ["glb"]}
    if operation == "retexture":
        payload.setdefault("texture_model", "meshy-7")
    else:
        payload["ai_model"] = "latest"
    created = meshy_json(path, payload)
    task_id = created.get("id") or created.get("result")
    if not task_id:
        raise RuntimeError("Meshy did not return a task ID.")

    task_path = ("/openapi/v2/tasks" if version == "v2" else path) + "/" + quote(task_id, safe="")
    deadline = time.monotonic() + 900
    while time.monotonic() < deadline:
        task = meshy_json(task_path)
        status = task["status"]
        if status == "SUCCEEDED":
            result = task.get("output") or task
            glb_url = (result.get("model_urls") or {}).get("glb")
            if not glb_url:
                raise RuntimeError(f"Meshy task {task_id} returned no GLB.")
            download_glb(glb_url, output)
            return task
        if status not in ("PENDING", "IN_PROGRESS"):
            raise RuntimeError(f"Meshy task {task_id}: {status}")
        time.sleep(5)
    raise TimeoutError(f"Meshy task {task_id} is still running; check {task_path} before resubmitting.")


def import_glb(output_path):
    import bpy

    before = set(bpy.context.scene.objects.keys())
    result = bpy.ops.import_scene.gltf(filepath=str(output_path))
    if "FINISHED" not in result:
        raise RuntimeError("Blender did not finish importing the GLB.")
    for obj in bpy.context.scene.objects:
        if obj.name not in before and obj.type == "MESH":
            print(obj.name, tuple(obj.dimensions), len(obj.data.polygons),
                  [slot.name for slot in obj.material_slots])
```

## Constraints

### MUST DO
- Treat a generated model as a starting asset; validate it before export.
- Keep the task ID on timeout so you can check the same task instead of paying for a duplicate.

### MUST NOT DO
- Put the API key in the skill, command arguments, or Blender MCP calls. Never send the bearer token to the GLB download host.
- Overwrite the source file or replace scene objects when importing the result.

## Reference Guide

| Topic | Reference | Load When |
|-------|-----------|-----------|
| Meshy endpoints | [Meshy API docs](https://docs.meshy.ai/) | Before changing request parameters |
| Blender MCP | `../references/mcp-tools.md` | Before importing into Blender |
| Reference Analysis | `../references/reference-image-match.md` | When the user supplies a reference image |
| Asset Validation | `../references/validation-checklist.md` | Before handing off the asset |

## Knowledge Reference

Meshy, text-to-3D, image-to-3D, multiview, retexture, GLB, Blender MCP, asset validation
