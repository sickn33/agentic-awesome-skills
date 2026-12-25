# Check a remote handoff

Run checks on the authorized development host. Use trusted tools and omit private names, network addresses, directory listings and raw logs from the reply. Stop before modifying a session or starting a service outside the request.

## Find the right pane

In a POSIX shell inside tmux, use the pane inherited by the agent. If the pane variable is absent, stop and identify the target manually.

```sh
if [ -n "$TMUX" ] && [ -n "$TMUX_PANE" ]; then
  tmux display-message -p -t "$TMUX_PANE" 'session=#{session_id} pane=#{pane_id} dead=#{pane_dead}'
fi
```

A missing result means unknown. A dead pane cannot run more work. For a live pane, check that its job or log actually belongs to this task. Numeric targets apply only to that tmux server. On reconnect, use the same host, account and socket. From outside tmux, list sessions privately and attach to the existing one with its exact ID, for example `tmux attach-session -t '$2'`. Inside tmux, use the session picker. Do not detach other clients.

For Herdr, check the existing session list with `herdr session --help` to confirm the installed syntax. Use `herdr session attach NAME` only for a known existing session. For Rex, use the host's existing workspace selection and verify the job there. If the executable or version is unknown, ask for the session label shown in the client. Do not guess a launch command.

## Verify an existing preview manually

Use an authorized, known public GET route on the SSH host. Review the expected **project-specific** string first. Example for a small static HTML page, with a 3 second timeout and a 256 KiB size limit. Replace the port, route and marker. Do not include authentication material or a query string. This POSIX example requires curl with `--max-filesize` and a small text response.

```sh
if reply=$(curl -q --noproxy '*' --silent --max-time 3 --max-filesize 262144 \
    --write-out '\n%{http_code}' 'http://127.0.0.1:5173/'); then
  code=$(printf '%s\n' "$reply" | tail -n 1)
  if [ "$code" = 200 ] && printf '%s\n' "$reply" | grep -Fq '<title>Orchid Board</title>'; then
    printf '%s\n' 'Host matched. Phone untested.'
  else
    printf '%s\n' 'Unverified. Check the route and project.'
  fi
else
  printf '%s\n' 'Unverified. Check the listener, namespace and response size.'
fi
unset reply code
```

Do not follow redirects. For a large page, prefer a small project-specific health endpoint. A generic "OK" cannot distinguish projects. On machines without these tools, inspect the same evidence using an existing client with redirects disabled.

## Failure branches

- **Nothing listening** — Check whether the job exited. A new preview can be started only under the user's existing authorization. For an already installed Vite project, a dedicated terminal pane can run `./node_modules/.bin/vite --host 127.0.0.1 --port 5173 --strictPort`. Confirm the working directory and dependencies first. This runs project configuration. Stop only that foreground server with Ctrl-C when done.
- **Wrong project** — Preserve the listener. Inspect only the intended project's startup line. Offer another port and repeat the identity check.
- **Docker or WSL** — Compare a check inside the environment with one on the SSH host. If only the inner check works, inspect the existing loopback port mapping. Obtain permission before changing container or forwarding configuration.
- **Phone cannot open a matching host page** — Check that the viewer uses the right saved host and SSH forward. A different phone-side port changes the URL. A local-only server remains private.
- **Logging in or redirects** — Stop at the first redirect. Ask for an approved test route or a user check. Never copy cookies or bearer tokens to reproduce a logged-in page.
- **Only live reload fails** — Inspect the WebSocket URL in the client and compare the port and scheme to the working forwarded page. Do not disable host checks.
- **Connection dropped during a write** — Inspect the resulting state before retrying, especially after deployments or data changes.
