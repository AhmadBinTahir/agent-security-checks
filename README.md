# Agent security checks

Two small checks that run in your browser: **https://ahmadbintahir.github.io/agent-security-checks/**

1. **Is your workflow running a patched agent?** Paste a GitHub Actions workflow. The page finds AI-agent actions, resolves the tag, branch or commit hash they use, and compares it with published security advisories.
2. **What is hiding in this text?** Paste a command, an issue or an instructions file. The page lists terminal control sequences, invisible characters and direction overrides, and shows them.

What you paste is not uploaded. A Content Security Policy blocks requests to other sites.

## Limits

- A finding means the file *refers to* an affected version. It does not prove that the workflow can be exploited.
- "Unknown version" is not a clean result.
- The workflow check reads `uses:` lines without a full YAML parser. For CI, use [pinlag](https://github.com/AhmadBinTahir/pinlag).
- Advisory data is bundled and dated; the page shows the date. It covers `anthropics/claude-code-action`, `google-github-actions/run-gemini-cli` and `openai/codex-action`.

## Run it yourself

It is a static page with no build step. Serve the folder with any web server, for example `python -m http.server`. Run the tests with `npm test`.

`termveil.browser.js` is built from [termveil](https://github.com/AhmadBinTahir/termveil), and `pinlag-data.json` comes from pinlag.

MIT licence. Made by Ahmad Bin Tahir.
