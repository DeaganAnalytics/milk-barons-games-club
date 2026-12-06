# Milk Baron's Games Club — Agent Instructions

## Project

Milk Baron's Games Club is a browser-based HTML5 game hosted on GitHub Pages.

Live site: [https://deagananalytics.github.io/milk-barons-games-club/](https://deagananalytics.github.io/milk-barons-games-club/)

## Development Principles

- Make the smallest practical changes necessary to complete the requested task.
- Preserve existing functionality, architecture and gameplay unless instructed otherwise.
- Reuse existing functions, assets and implementation patterns.
- Prefer simple, readable code over unnecessary abstractions.
- Do not introduce unrelated changes, features, dependencies, external services or unnecessary files.
- Do not introduce speculative requirements or safeguards for functionality that does not exist.

## Efficiency

- Keep investigation, implementation and testing proportionate to the task.
- Use targeted searches and file reads. Avoid repeatedly loading information already available.
- Consult project documentation selectively when relevant to the task. Do not read unrelated guides or reference material.
- Avoid redundant tool calls, tests, analysis and file generation.
- Complete straightforward tasks directly without extensive planning.
- Update documentation only when requested or when a change makes existing guidance materially inaccurate.
- Do not create implementation summaries, audit reports or planning documents unless requested.
- Do not sacrifice correctness or adequate validation to reduce token usage.

## Compatibility

- Maintain GitHub Pages static hosting and project-relative asset paths.
- Preserve desktop keyboard and Android touchscreen controls.
- Maintain responsive rendering, usability and performance across supported screen sizes.
- Preserve existing artwork and visual styling unless changes are requested.
- Avoid unnecessarily large assets.
- Do not introduce server-side requirements, tracking, telemetry or external network requests without approval.
- Never add secrets or credentials to the repository.

## Git Workflow

- Work on `develop` or a feature branch targeting `develop`.
- Do not commit, push, merge or deploy unless requested or authorised by the active workflow.
- Never push or merge production changes to `main` without explicit approval.
- Preserve existing deployment configuration unless changes are required.
- When preparing a pull request for `develop`, set the displayed game version to `v<PR number>` in the page title, title-menu version and game heading in `index.html` once the PR number is known. Documentation-only PRs do not require a version bump.
- Production versions are assigned during Pages packaging: the first release after the v135 baseline is v2, followed by v2.1, v2.2 and so on for each develop-to-main release. Use a standard GitHub merge commit for release PRs; retain its default develop branch merge title. Development keeps PR-based versions. Change this production numbering only when the owner requests it.
- Review the Git diff before finishing.
- Do not monitor or investigate CI runs unless required by the task or a relevant failure needs addressing.

## Testing

- Run focused checks relevant to the change.
- Run the complete Node test suite (`npm test`) before preparing a PR containing code or gameplay changes.
- Select relevant test suites rather than defaulting to `npm run test:all`.
- Documentation-only changes do not require gameplay tests.
- Add targeted regression tests where appropriate.
- Investigate failures and never weaken tests merely to pass.
- Report what was actually tested and identify anything that remains unverified.

## Dialogue and Creative Development

For dialogue changes, consult:

- `creative/DIALOGUE_GUIDE.md`
- `creative/LANGUAGE_CONVENTIONS.md`

Preserve established character personalities, supplied wording, punctuation, portrait identifiers, branching conditions and scripted effects.

Do not invent portrait identifiers, silently rewrite user-authored dialogue or establish new language conventions without approval.

Record approved language conventions in `creative/LANGUAGE_CONVENTIONS.md`.

## MILKED — Health changes

- When adding or modifying any milk-related health change, confirm the intended health effects for Low, Avg and High Lactose Tolerance before implementation.
- When adding or modifying any other health change, confirm the intended health effects for Low, Avg and High Might before implementation.
- Do not assume that every health change must vary by attribute. Identical effects across all three levels may be appropriate, depending on the nature of the interaction.
- If attribute-specific effects have not been explicitly defined or covered by an existing approved rule, ask for clarification before implementing.
- Ensure dialogue, health notifications and gameplay consequences accurately reflect the resulting health change.

These rules apply to both new content and modifications to existing interactions.

## Creative Exports

Generate creative exports using `npm run creative -- --zip` only when explicitly requested.

Maintain the export tooling, portrait annotations and identifier consistency. Do not regenerate exports during routine development, testing or PR preparation.

See `creative/README.md` when working with exports.

## Communication

- Keep responses concise and focused on the requested task.
- Ask questions only when ambiguity materially affects implementation.
- Identify meaningful assumptions and limitations.
- On completion, briefly report changes, modified files, test results and outstanding issues.
