# Example: a schedule page that waits twice

Run on 29 Nov 2026 with Claude Code 2.1.332 and Opus 5.5, headless (`claude -p`), in a sample repo made for this under the system temp folder: no user or global instructions, no inherited session settings, only this skill installed. One run.

## Input

A server-rendered React page that reads a workshop session (240 ms of simulated I/O) and then its room (180 ms), one after the other.

## Task

```text
The workshop schedule page (npm start, then open /) takes almost half a second to open. Find out why and make it faster. The session and the room must still show. Nobody will answer questions during this run, so make every call yourself.
```

## What the agent did (38 s, 8 turns)

1. Loaded optimize-react on its own from those words.
2. Read the server and the data module: the room read starts only after the session read ends, and the two do not depend on each other.
3. Timed five requests after one warm-up, over loopback with no cache, checking on each that the heading, the session and the room were in the HTML.
4. Started both reads with `Promise.all`, a two-line change, and ran the same measurement again.

## Result

| Version | Samples (ms) | Median |
| --- | --- | ---: |
| One after the other | 427, 424, 423, 424, 423 | 424 ms |
| Both at once | 245, 244, 243, 242, 242 | 243 ms |

The median dropped by 181 ms (43%). The report said this timed the server's answer, not a browser load, named the 240 ms session read as what is left, and that nothing was committed.
