# UML Sequence notation (`scripts/notations/sequence.py`)

Use `SequenceDiagram` for request/response flows, auth handshakes, payment
retries, and webhook lifecycles. It computes actor widths, horizontal column
gaps, activation bars, `alt`/`opt`/`loop` combined fragments, and automatic
multi-page splits deterministically.

## Import

```python
from drawio_kit import SequenceDiagram, run_build_cli
# Or directly: from notations.sequence import SequenceDiagram
```

## API

- `seq = SequenceDiagram(title, *, preset="pastel-technical", subtitle="", max_page_height=860, id_seed=None)`
- `seq.actor(key, label, *, role=None)` registers an actor column left to right.
- `seq.message(src, dst, label, *, reply=False, async_msg=False, kind=None, activate_target=False, deactivate_source=False)` adds a solid call, dashed open-arrow reply (`reply=True`), async call (`async_msg=True`), or right-hand self-call when `src == dst`.
- `seq.activate(actor_key)` and `seq.deactivate(actor_key)` explicitly open and close activation bars on a lifeline.
- `seq.note(actor_key, text, *, side="right")` attaches a side note beside a lifeline and automatically widens the adjacent column gap so nothing collides.
- `seq.begin_frame(kind, condition="")`, `seq.else_section(condition="")`, `seq.end_frame()` create UML combined fragments (`alt`, `opt`, `loop`, `par`, `break`, `critical`) with dashed dividers.
- `seq.build_book()` returns a `DiagramBook`, splitting tall scenarios cleanly into `"<Title> (1/N)"`, `"<Title> (2/N)"` when height exceeds `max_page_height`.

## Validation

Run with `--notation sequence` to verify that every message arrow carries a
label (`SEQ_UNLABELED_MESSAGE`) and progresses monotonically down the page
(`SEQ_NON_MONOTONIC_Y`) without false crossing warnings on vertical lifelines
or `else` dividers:

```bash
python3 "<SKILL_DIR>/scripts/validate_drawio.py" --strict-warnings --notation sequence path/to/seq.drawio
```

## Example

```python
from pathlib import Path
from drawio_kit import SequenceDiagram, run_build_cli


def build(presets_file: Path | None):
    seq = SequenceDiagram(
        "Checkout payment flow",
        preset="pastel-technical",
        subtitle="Synchronous authorization with idempotent retry",
        id_seed="checkout-seq",
        presets_override=presets_file,
    )
    seq.actor("client", "Web Client", role="purple")
    seq.actor("api", "Order API", role="blue")
    seq.actor("psp", "Payment Gateway", role="amber")
    seq.actor("db", "Orders DB", role="teal")

    seq.message("client", "api", "POST /orders (Idempotency-Key)", activate_target=True)
    seq.message("api", "db", "INSERT order status=pending", activate_target=True)
    seq.message("db", "api", "order_id", reply=True, deactivate_source=True)
    seq.message("api", "psp", "authorize(amount, key)", activate_target=True)

    seq.begin_frame("alt", "[authorized]")
    seq.message("psp", "api", "200 OK (tx_id)", reply=True)
    seq.message("api", "db", "UPDATE status=paid")
    seq.message("api", "client", "201 Created", reply=True)
    seq.else_section("[declined or timeout]")
    seq.message("psp", "api", "402 / 504 error", reply=True, deactivate_source=True)
    seq.note("api", "Keep pending state\nfor safe client retry", side="right")
    seq.message("api", "client", "402 Payment Required", reply=True, deactivate_source=True)
    seq.end_frame()

    return seq.build_book()


if __name__ == "__main__":
    raise SystemExit(run_build_cli(Path(__file__).with_suffix(".drawio"), build, notation="sequence"))
```
