# Verify a hybrid TLS rollout

Use a disposable loopback server to check the actual negotiated TLS 1.3 key agreement. This fixture uses a locally trusted, one-day RSA test certificate on each path so certificate verification remains active and separate from the key agreement.

## Run the fixture

Use Python 3 and an OpenSSL build with the named groups. Check the vendor advisories for the deployment version separately. Save the Python block as `tls_fixture.py` in an empty scratch directory, then run the commands in that directory. The script starts its own loopback servers, generates a disposable key and certificate, and leaves the logs and fixture material under a fresh scratch subdirectory.

```python
import argparse
import json
import os
from pathlib import Path
import re
import socket
import subprocess
import tempfile
import time


HYBRID = "X25519MLKEM768"
TRANSITION = f"{HYBRID}:X25519"
WINDOWS_FLAGS = subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0


def run(openssl, *arguments, **options):
    return subprocess.run(
        [openssl, *arguments], capture_output=True, text=True,
        timeout=12, creationflags=WINDOWS_FLAGS, **options
    )


def port_for_fixture():
    with socket.socket() as reservation:
        reservation.bind(("127.0.0.1", 0))
        return reservation.getsockname()[1]


def check_handshake(openssl, scratch, name, server_groups, client_groups, expected):
    port = port_for_fixture()
    server_log = scratch / f"{name}.server.log"
    with server_log.open("wb") as output:
        server = subprocess.Popen(
            [openssl, "s_server", "-accept", f"127.0.0.1:{port}", "-tls1_3",
             "-cert", str(scratch / "cert.pem"), "-key", str(scratch / "key.pem"),
             "-groups", server_groups, "-serverpref", "-www", "-naccept", "1"],
            stdin=subprocess.DEVNULL, stdout=output, stderr=subprocess.STDOUT,
            creationflags=WINDOWS_FLAGS,
        )
        try:
            deadline = time.monotonic() + 5
            while "ACCEPT" not in server_log.read_text(errors="replace"):
                if server.poll() is not None or time.monotonic() >= deadline:
                    raise RuntimeError(server_log.read_text(errors="replace"))
                time.sleep(0.025)
            client = run(
                openssl, "s_client", "-connect", f"127.0.0.1:{port}", "-tls1_3",
                "-servername", "localhost", "-verify_hostname", "localhost",
                "-verify_return_error", "-CAfile", str(scratch / "cert.pem"),
                "-groups", client_groups, "-brief", "-no_ign_eof", input="",
            )
        finally:
            if server.poll() is None:
                server.terminate()
            server.wait(timeout=5)

    diagnostic = client.stdout + client.stderr
    (scratch / f"{name}.client.log").write_text(diagnostic, encoding="utf-8")
    match = re.search(
        r"(?:Negotiated TLS1\.3 group|Peer Temp Key|Server Temp Key):\s*([-\w]+)",
        diagnostic, re.IGNORECASE,
    )
    group = match.group(1).lower() if match else None
    established = "CONNECTION ESTABLISHED" in diagnostic
    print(json.dumps({
        "case": name, "client_exit": client.returncode,
        "established": established, "group": group,
    }))
    if expected is None:
        # The same certificate and hybrid-only server must also pass a capable client.
        assert client.returncode != 0 and not established and group is None, diagnostic
    else:
        assert client.returncode == 0 and established, diagnostic
        assert "Verification: OK" in diagnostic, diagnostic
        assert group == expected.lower(), f"{name}: expected {expected}, got {group}"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--openssl", default="openssl")
    parser.add_argument("--baseline", action="store_true")
    args = parser.parse_args()
    scratch = Path(tempfile.mkdtemp(prefix="hybrid-tls-", dir=Path.cwd()))
    print(run(args.openssl, "version", check=True).stdout.strip())
    run(
        args.openssl, "req", "-x509", "-newkey", "rsa:2048", "-sha256", "-noenc",
        "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost",
        "-days", "1", "-keyout", str(scratch / "key.pem"),
        "-out", str(scratch / "cert.pem"), check=True,
    )

    groups = "X25519" if args.baseline else TRANSITION
    check_handshake(args.openssl, scratch, "capable", groups, TRANSITION, HYBRID)
    check_handshake(args.openssl, scratch, "legacy-exception", groups, "X25519", "X25519")
    check_handshake(args.openssl, scratch, "required-capable", HYBRID, HYBRID, HYBRID)
    check_handshake(args.openssl, scratch, "required-legacy", HYBRID, "X25519", None)


if __name__ == "__main__":
    main()
```

```powershell
python .\tls_fixture.py --baseline
python .\tls_fixture.py
```

Use `--openssl` with the executable's path when OpenSSL is outside PATH. The first command deliberately models a classical-only server and exits 1 because the capable client negotiates X25519. The second command uses the rollout policy and checks all four cases.

| Case | Server policy | Observed on Windows with OpenSSL 3.5.5 |
| --- | --- | --- |
| Capable client | Hybrid preferred and classical allowed | Verified session negotiated X25519MLKEM768 |
| Classical-only client | Explicit classical exception permitted | Verified session negotiated X25519 |
| Capable client | Hybrid required | Verified session negotiated X25519MLKEM768 |
| Classical-only client | Hybrid required | Client exited 1 without a session |

Check negotiated groups and certificate verification during a real rollout. A successful handshake or a configured group list on its own is weaker evidence. The fixture checks protocol behavior on an isolated test build. Production patch readiness, latency, certificate migration, and other providers require separate validation. [OpenSSL group configuration](https://docs.openssl.org/3.5/man3/SSL_CTX_set1_curves/) · [RFC 10024](https://www.rfc-editor.org/info/rfc10024/)
