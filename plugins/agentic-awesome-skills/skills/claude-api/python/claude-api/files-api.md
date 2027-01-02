# Files API — Python

> AAS-reviewed adaptation of the upstream Anthropic skill; see the root SKILL.md for authorization and resource boundaries. SDK/model feature claims below are version-sensitive examples; verify the selected model and pinned SDK before running. No live API or agent execution was performed during this catalog review.

The Files API uploads files for use in Messages API requests. Reference files via `file_id` in content blocks, avoiding re-uploads across multiple API calls.

These examples target the [generally available Files API](https://platform.claude.com/docs/en/build-with-claude/files) and python SDK 1.2.0. Older beta headers change response shapes and pagination. Migrate the SDK and request shape together.

Confirm file ownership, destination and retention before transfer. Use a reviewed, size-limited local fixture. Record upload IDs privately for cleanup, including interrupted requests. Files persist until deletion or configured expiry. Check current upload and billing limits in your workspace. Use an overall byte, time and file-count budget across downloads.

## Upload a File

```python
import anthropic

client = anthropic.Anthropic()

with open("report.pdf", "rb") as source:
    uploaded = client.files.upload(file=("report.pdf", source, "application/pdf"))
record_private_upload(uploaded.id)
print(f"Size: {uploaded.size_bytes} bytes")
```

---

## Use a File in Messages

### PDF / Text Document

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": [
            {"type": "text", "text": "Summarize the key findings in this report."},
            {
                "type": "document",
                "source": {"type": "file", "file_id": uploaded.id},
                "title": "Q4 Report",           # optional
                "citations": {"enabled": True}   # optional, enables citations
            }
        ]
    }],
)
if response.stop_reason != "end_turn":
    raise RuntimeError("Incomplete document response")
summary = "".join(b.text for b in response.content if b.type == "text")
```

### Image

```python
with open("photo.png", "rb") as source:
    image_file = client.files.upload(file=("photo.png", source, "image/png"))

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": [
            {"type": "text", "text": "What's in this image?"},
            {
                "type": "image",
                "source": {"type": "file", "file_id": image_file.id}
            }
        ]
    }],
)
```

---

## Manage Files

### List Files

```python
files = client.files.list(ids=[uploaded.id])
for f in files.data:
    print(f"Size: {f.size_bytes} bytes")
```

### Get File Metadata

```python
file_info = client.files.retrieve_metadata(uploaded.id)
```

### Delete a File

```python
if retention_plan.requires_deletion(uploaded.id):
    client.files.delete(uploaded.id)
```

### Download a File

Only files created by the code execution tool or skills can be downloaded (not user-uploaded files).

```python
from pathlib import Path
import tempfile

def save_generated_text(client, file_id, approved_ids):
    if file_id not in approved_ids:
        raise PermissionError("Unapproved output")
    meta = client.files.retrieve_metadata(file_id)
    if (meta.downloadable is not True or meta.mime_type != "text/plain"
            or not 0 <= meta.size_bytes <= 16 * 1024 * 1024):
        raise ValueError("Unexpected output metadata")
    data = bytearray()
    with client.files.with_streaming_response.download(file_id) as download:
        for chunk in download.iter_bytes(chunk_size=65536):
            if len(data) + len(chunk) > meta.size_bytes:
                raise ValueError("Download exceeded declared length")
            data.extend(chunk)
    if len(data) != meta.size_bytes or b"\x00" in data:
        raise ValueError("Incomplete or binary output")
    data.decode("utf-8", errors="strict")
    target = Path(tempfile.mkdtemp(prefix="claude-output-")) / "output.txt"
    with target.open("xb") as handle:
        handle.write(data)
    return target
```

---

## Full End-to-End Example

Upload a synthetic document once under a delete-after-use policy. The application supplies a private upload ledger and an escaped display function. Report any cleanup failure and reconcile the existing upload before retrying.

```python
import anthropic

client = anthropic.Anthropic()

# 1. Upload once
with open("contract.pdf", "rb") as source:
    uploaded = client.files.upload(file=("contract.pdf", source, "application/pdf"))
try:
    record_private_upload(uploaded.id)

    # 2. Ask multiple questions using the same file_id
    questions = [
        "What are the key terms and conditions?",
        "What is the termination clause?",
        "Summarize the payment schedule.",
    ]

    for question in questions:
        response = client.messages.create(
            model="claude-opus-5-5",
            max_tokens=1024,
            messages=[{
                "role": "user",
                "content": [
                    {"type": "text", "text": question},
                    {
                        "type": "document",
                        "source": {"type": "file", "file_id": uploaded.id}
                    }
                ]
            }],
        )
        if response.stop_reason != "end_turn":
            raise RuntimeError("Incomplete document response")
        text = "".join(b.text for b in response.content if b.type == "text")
        display_private_result(text)

finally:
    client.files.delete(uploaded.id)
```

Uploads/listing/deletion require authorized file scope. Close local handles with context managers, retain IDs privately, paginate listings when needed, and delete only files owned by this workflow under the agreed retention plan. Downloads must be bounded, type-checked, saved exclusively into a new private directory and never executed automatically. Check current platform coverage before use.
