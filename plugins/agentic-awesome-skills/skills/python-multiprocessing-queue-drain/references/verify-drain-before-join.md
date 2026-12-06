# Verify that Python queue producers can exit

Two spawned workers each enqueue two 1 MiB results and a completion message. An event from each worker confirms its `put()` calls returned. The parent tracks counts and order per worker because the shared queue may interleave the two producers.

Save the Python block as `verify_queue_shutdown.py` and run it as a file with CPython. It uses the standard library.

```text
python verify_queue_shutdown.py join-first
python verify_queue_shutdown.py drain-first
python verify_queue_shutdown.py worker-error
```

```python
import argparse
import json
import multiprocessing
import platform
from queue import Empty
from time import monotonic


RECORD_BYTES = 1024 * 1024
WAIT_SECONDS = 10


class WorkerFailed(Exception):
    pass


def produce(worker_id, results, queued, fail):
    if fail:
        raise SystemExit(7)
    payload = bytes([worker_id + 1]) * RECORD_BYTES
    for sequence in range(2):
        results.put((worker_id, sequence, payload))
    results.put((worker_id, None, b""))
    queued.set()


def drain(results, workers):
    records = {worker_id: [] for worker_id in workers}
    finished = set()
    deadline = monotonic() + WAIT_SECONDS
    while len(finished) < len(workers):
        remaining = deadline - monotonic()
        if remaining <= 0:
            raise TimeoutError(f"missing completion from {sorted(set(workers) - finished)}")
        try:
            worker_id, sequence, payload = results.get(timeout=min(0.2, remaining))
        except Empty:
            failed = {key: worker.exitcode for key, worker in workers.items()
                      if worker.exitcode not in (None, 0)}
            if failed:
                raise WorkerFailed(f"producer exits before completion: {failed}")
            continue
        if worker_id in finished:
            raise AssertionError(f"message after completion from {worker_id}")
        if sequence is None:
            finished.add(worker_id)
            continue
        if payload != bytes([worker_id + 1]) * RECORD_BYTES:
            raise AssertionError(f"damaged payload from {worker_id} at {sequence}")
        records[worker_id].append(sequence)
    return records


def check(mode):
    context = multiprocessing.get_context("spawn")
    results = context.Queue()
    workers = {}
    queued = {worker_id: context.Event() for worker_id in range(2)}
    try:
        for worker_id, signal in queued.items():
            worker = context.Process(
                target=produce,
                args=(worker_id, results, signal, mode == "worker-error" and worker_id == 1),
            )
            worker.start()
            workers[worker_id] = worker

        if mode == "join-first":
            if not all(signal.wait(WAIT_SECONDS) for signal in queued.values()):
                raise TimeoutError("producers did not acknowledge their puts")
            workers[0].join(timeout=0.25)
            if not workers[0].is_alive():
                raise RuntimeError("the early-join hang did not reproduce")
            print("early join timed out after producers acknowledged their puts")

        try:
            records = drain(results, workers)
        except WorkerFailed as error:
            if mode != "worker-error" or workers[1].exitcode != 7:
                raise
            print(f"expected failure surfaced: {error}")
            return 0
        if mode == "worker-error":
            raise AssertionError("a missing producer was reported as success")

        if records != {0: [0, 1], 1: [0, 1]}:
            raise AssertionError(f"unexpected records: {records}")
        for worker in workers.values():
            worker.join(timeout=WAIT_SECONDS)
        exits = [worker.exitcode for worker in workers.values()]
        if exits != [0, 0]:
            raise AssertionError(f"unexpected worker exits: {exits}")
        print(json.dumps({"records": records, "worker_exits": exits}))
        return int(mode == "join-first")
    finally:
        for worker in workers.values():
            worker.join(timeout=1)
            if worker.is_alive():
                worker.terminate()
                worker.join(timeout=WAIT_SECONDS)
            if worker.is_alive():
                raise RuntimeError("fixture child could not be stopped")
            worker.close()
        results.close()
        results.join_thread()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("join-first", "drain-first", "worker-error"))
    args = parser.parse_args()
    print(f"CPython {platform.python_version()}, start method spawn")
    raise SystemExit(check(args.mode))
```

- `join-first` observes the early join timeout after the acknowledgements. The recovery drain reads all four records and both children exit 0. The command exits 1 to flag the reproduced ordering failure.
- `drain-first` consumes all four records and both completion messages before joining. The command exits 0 with both child exit codes 0.
- `worker-error` observes the second worker exit 7 before writing. The parent reports that worker as missing and exits 0 after verifying that expected failure path.

The fixture checks payload integrity and record order within each producer. The forced cleanup in `finally` is only for the test's own subprocesses if waiting for them expires. A child killed while writing to the queue, cross-platform behavior, and a production pipeline are outside the test.
