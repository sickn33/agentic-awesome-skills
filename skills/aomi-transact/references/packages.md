# Discover packages for an agent

Use the npm CLI that exposes `aomi library --help` for SDK 8 package
discovery. The Library lists packages by `publisher/name`. An agent such
as `aomi/main` has its own set of enabled packages. A package can supply
instructions, tools, or both.

```sh
aomi library list --search lending --chain base
aomi library list --agent aomi/main
aomi library show aomi/aave --instructions
```

Choose an ID from the current results. The package details show its
capabilities, checks and secret slots. To inspect the tools and instructions
in the context of a particular agent, use
`aomi library show <publisher/name> --agent <publisher/agent> --instructions`.
To ask that agent a question, use `aomi chat --agent <publisher/agent> "Which lending packages can I use?"`.

For a new integration, use the [aomi-build coding-assistant skill](https://github.com/aomi-labs/skills/tree/84c2eb68d3ad9013b94bf5fc1abbed260af37d24/aomi-build).

## Source and attribution

This reference comes from the [upstream collection](https://github.com/aomi-labs/skills/tree/84c2eb68d3ad9013b94bf5fc1abbed260af37d24/aomi-transact).

MIT License

Copyright (c) 2025 Aomi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
