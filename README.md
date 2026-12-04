# Milk Baron's Games Club

A retro RPG-style browser game set in an eccentric milk-themed casino, developed as an experiment in AI-assisted game development using OpenAI Codex.

## Play

- [Production game](https://deagananalytics.github.io/milk-barons-games-club/)
- [Development build](https://deagananalytics.github.io/milk-barons-games-club/dev/)

Move using WASD, the arrow keys or the on-screen directional buttons. Press E, Space or Interact to interact with characters and gameplay stations.

Explore the club, meet its inhabitants and try your luck at its various games.

## Run locally

From the repository root:

```bash
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000).

The game uses native browser modules and runs directly from static files.

## Development

See:

- [Agent instructions](AGENTS.md) — development rules and workflows.
- [Development guide](DEVELOPMENT_GUIDE.md) — code locations and implementation guidance.
- [Test audit](TEST_AUDIT.md) — test coverage, findings and validation results.
- [Deployment guide](DEPLOYMENT_GUIDE.md) — GitHub Pages infrastructure, deployment and recovery.

Use Node 24.

### Testing

| Command | Purpose |
| --- | --- |
| `npm test` | Complete Node test suite |
| `npm run test:pages` | Packaged startup, assets and input checks |
| `npm run test:browser` | Extended browser gameplay tests |
| `npm run test:soundtrack` | Soundtrack browser tests |
| `npm run test:all` | Complete Node and browser test suites |

Run tests proportionate to the changes, following `AGENTS.md`.

Browser tests require Chromium or Google Chrome, Bash, Python 3 and curl. Set `CHROMIUM`, `TEST_HTTP_PORT` or `TEST_DEBUG_PORT` if needed.

## Creative reference exports

Creative exports are generated on demand from the game source.

Install dependencies:

```bash
npm ci
python3 -m pip install -r creative/requirements.txt
```

With Chromium installed, generate the exports:

```bash
npm run creative -- --zip
```

Output files are available in `creative/output/`.

See [creative exports](creative/README.md) for options, output scope and annotation instructions.

## GitHub Pages

- Production is published from `main`.
- Development is published from `develop`.

Open feature PRs against `develop`. Promote tested changes through a PR from `develop` to `main` with explicit owner approval.

See [Deployment guide](DEPLOYMENT_GUIDE.md) for publishing behaviour, configuration, rollback and recovery procedures.
