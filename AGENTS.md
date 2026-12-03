# Milk Baron's Games Club — Agent Instructions

## Project Overview
Milk Baron's Games Club is a browser-based HTML5 game project hosted publicly using GitHub Pages.

Live website:
https://deagananalytics.github.io/milk-barons-games-club/

The project is developed iteratively using AI coding agents, particularly OpenAI Codex. Prioritise simple, reliable implementations that preserve existing gameplay and functionality.

## Core Development Principles
- Make the smallest practical changes necessary to complete the requested task.
- Preserve existing functionality unless explicitly instructed otherwise.
- Do not refactor, rename, reorganise or rewrite unrelated code.
- Reuse existing functions, components, assets and patterns wherever practical.
- Prefer straightforward, readable code over unnecessary abstractions.
- Do not introduce dependencies, frameworks, build tools or external services without approval.
- Avoid creating unnecessary files or duplicating existing functionality.
- Maintain the existing project architecture unless a change is explicitly requested.
- Do not implement additional features beyond the requested scope.

## Repository and File Management
- Inspect relevant files before modifying them.
- Read only the files needed to understand and complete the task; expand the search when necessary.
- Preserve existing file names and directory structure unless changes are required.
- Avoid modifying unrelated configuration, documentation or assets.
- Do not delete existing assets or code without a clear reason.
- Keep changes focused and easy to review through Git diffs.
- Do not commit, push, merge or deploy changes unless explicitly requested or required by the active workflow.

## GitHub Pages Compatibility
- Public URL: https://deagananalytics.github.io/milk-barons-games-club/
- Maintain compatibility with GitHub Pages static hosting.
- Do not introduce server-side runtime requirements.
- Use relative paths for scripts, stylesheets and assets where appropriate.
- Do not assume the website is hosted at the domain root.
- Preserve the existing entry point and deployment structure.
- Do not modify GitHub Actions, publishing settings or deployment configuration unless specifically required.
- Avoid changes that could break existing published URLs.
- Assume changes merged into the publishing branch may become publicly visible automatically.

## Gameplay and Compatibility
- Preserve existing gameplay mechanics unless a change is explicitly requested.
- Maintain compatibility with modern desktop and mobile browsers.
- Support desktop keyboard controls and Android touchscreen controls.
- Avoid changes that introduce unnecessary input latency or reduce responsiveness.
- Preserve existing game state, movement, collision and rendering behaviour unless the task requires modification.
- Ensure visual changes work across different screen sizes and orientations where practical.
- Do not remove existing accessibility or usability features.

## Assets and Visual Changes
- Reuse existing assets where practical.
- Keep new assets appropriately sized for web delivery.
- Avoid introducing large files unnecessarily.
- Use consistent visual styling with the existing game.
- Do not replace existing artwork unless explicitly requested.
- Ensure asset paths work under the GitHub Pages project subdirectory.
- Do not introduce external asset hosting without approval.

## Testing and Validation
- Run focused checks relevant to the files and functionality changed.
- Prefer existing testing tools and workflows.
- Do not introduce an elaborate testing framework for a small change.
- Check for syntax errors and obvious runtime issues.
- For gameplay changes, verify the relevant controls and game mechanics where testing is available.
- For asset or deployment changes, check relative paths and GitHub Pages compatibility.
- Do not claim that browser or gameplay testing occurred unless it was actually performed.
- If testing is unavailable, explain what remains unverified.
- Avoid repeatedly running expensive or redundant checks.

## Efficiency and Codex Usage
- Keep investigation proportional to the task's complexity.
- Avoid repeatedly reading large files when the relevant context is already available.
- Use targeted searches and inspections where possible.
- Avoid unnecessary tool calls, repeated tests and unrelated analysis.
- Do not rewrite entire files when a small targeted change is sufficient, unless the file structure makes that impractical.
- Prefer completing straightforward tasks directly rather than creating extensive implementation plans.
- For complex or potentially disruptive changes, briefly explain the proposed approach before proceeding.
- Do not sacrifice correctness or adequate testing merely to reduce token usage.

## Security and Privacy
- Never add secrets, credentials, API keys or private tokens to the repository.
- Do not introduce analytics, tracking, advertising or telemetry without explicit approval.
- Do not add external network requests unless required and approved.
- Avoid unnecessary third-party services.
- Do not modify repository security settings or permissions without approval.

## Communication and Reporting
- Keep responses concise and focused on the requested task.
- Ask clarifying questions only when ambiguity materially affects implementation or risks breaking existing behaviour.
- Clearly identify assumptions when necessary.
- After completing a task, briefly summarise:
  - What changed.
  - Which files were modified.
  - What tests or checks were performed.
  - Any known limitations or outstanding issues.
- Do not provide lengthy explanations of routine implementation details unless requested.

## Priority
When instructions conflict, prioritise:
1. Explicit instructions in the current task and applicable higher-priority instructions.
2. Correctness, security and preservation of existing functionality.
3. Minimal, maintainable changes.
4. Compatibility with the existing project and GitHub Pages deployment.
5. Efficiency and reduced unnecessary Codex usage.

## Working on develop

- Start routine changes on `develop` or a feature branch targeting `develop`. Never push routine work to `main` or merge production changes without explicit user approval.
- Read `DEVELOPMENT_GUIDE.md` for the relevant implementation recipe. Follow existing patterns and avoid speculative or unrelated refactoring.
- Preserve supplied wording, punctuation, portrait identifiers, branching conditions and scripted effects. Report ambiguities and unsupported requirements.
- Run focused tests while developing, then run the complete Node suite with `npm test`. Add targeted regression tests where appropriate. Investigate failures, explain intentional expectation changes, and never weaken tests just to pass.
- Review the Git diff before finishing. Report tests passed, failed or skipped and any remaining uncertainty.
- Regenerate creative exports from source with `npm run creative -- --zip` when dialogue or portraits change. Maintain portrait annotations and identifier consistency. See `creative/README.md`.

## Pip dialogue

- Every line Pip speaks in a conversation must appear as a selectable response button with his exact words, even if there is only one option. Selecting it advances straight to the next beat. Keep explicit annotations such as `[Lie]` on the choice.
- Show direction-only dialogue beats in italics with no speaker heading. Keep the heading for spoken lines that also include a direction.
- Use **Continue** for advancing NPC dialogue or narration. Never use it in place of Pip's words or repeat his selected line in the dialogue panel.
- Put exit responses last in every dialogue menu. Mark new exits with `conversationExit: true` and keep conditional topics, including communist choices, above all exits after filtering or shuffling.
- Author new Pip lines as response choices. Existing `speaker: 'Pip'` beats use the shared conversion to buttons. Do not add more such placements or embed a literal `Pip:` prefix in dialogue text.
- Run `npm test` for the source scan and check the affected conversation in the browser when changing dialogue presentation.

## Game version

- Set the displayed game version to `v<PR number>` when preparing a pull request for `develop`. Update the page title, title-menu version and game heading in `index.html` once the PR number is known.

## Established in-universe language conventions

Milk Baron's Games Club has an established fictional vocabulary and profanity system. These conventions form part of the game's creative canon and must be respected when implementing or proposing dialogue.

### Universal vocabulary

The following substitutions apply to all characters, including Pip.

| Ordinary vocabulary | In-universe vocabulary |
| --- | --- |
| Utter | Udder |
| Utterly | Udderly |
| Calculator | Cowculator |
| Unbelievable | Unbullievable |
| Unbelievably | Unbullievably |

Apply appropriate plural forms and preserve capitalisation.

### Bull-exclusive vocabulary

The following substitutions apply only to bull characters, including security guards, the lifeguard, off-duty guards, the Target Practice Guard, the Backroom Creamery Guard and the bull waiter.

| Ordinary vocabulary | In-universe vocabulary |
| --- | --- |
| Move | Moove |
| Moves | Mooves |
| Moving | Mooving |
| Moved | Mooved |
| Movement | Moovement |
| Mistake | Misteak |
| Mistaken | Misteaken |
| Catastrophe | Cowtastrophe |
| Bureaucracy | Bureaucowcracy |
| Democracy | Democowcracy |
| Coward | Cow-herd |
| Promotion | Promootion |
| Commotion | Commoootion |
| Smooth | Smoooth |
| Stakeholder | Steakholder |
| Approval | Approoval |
| Improvement | Improovement |
| Fantastic | Fantas-tick |
| Ridiculous | Ridicowlous |
| Moot point | Moo point |

Apply appropriate grammatical variants.

Do not apply bull-exclusive substitutions to non-bull characters, even when they are speaking to or about bulls.

### Established fictional profanity

The following fictional profanity and exclamations are established and approved:

- Milkin
- Ploughing
- Plough off
- Milkin hell
- Milk and manure
- Oh milk
- Oh my milk
- For milk's sake
- For the love of milk
- Good meadows
- Merciful milk
- Sweet sacred milk
- By the horns
- By the Great Cow
- Thank the Great Cow
- Thank the Cow
- The Great Cow save the Baron
- The Great Cow bless the Baron
- Dairy heresy

Preserve character-specific speech patterns when selecting expressions. For example, the Professor's refined exclamations should differ from the guards' aggressive profanity.

The approved spelling is "milkin", without an apostrophe or trailing g.

### Ordinary profanity and expressions

The following ordinary mild profanities and expressions remain permitted:

- Damn
- Damn it
- Damned
- Hell
- Screw
- Jeez
- Good grief

Ordinary insults are also permitted where consistent with the character's personality.

Avoid introducing real-world religious exclamations, conventional strong profanity or censored variants of strong profanity.

Use established fictional alternatives for expressions involving God, heavens, goodness and bloody when used as exclamations or profanity.

Literal uses of words such as "bloody" to describe blood or violence remain permitted.

Avoid using "mate" as a form of address. Use alternatives consistent with the speaker's personality and social position.

### Creative approval requirements

When implementing or proposing new dialogue:

- Check the dialogue against the established universal and character-specific vocabulary conventions.
- Flag any proposed dialogue that conflicts with these conventions.
- Flag any new fictional vocabulary, profanity, religious expression or deliberate exception that would expand or alter the established conventions.
- Present the affected dialogue, the relevant convention and the proposed alternative or exception to the user for approval.
- Do not silently rewrite user-authored dialogue to resolve a conflict.
- Do not introduce new vocabulary conventions or profanity rules without explicit user approval.
- Do not treat a suggested pun as established vocabulary merely because it has been proposed.
- Once the user explicitly approves a new vocabulary convention, update this section of AGENTS.md accordingly.

These restrictions concern changes to established language conventions, not ordinary vocabulary that does not conflict with them.

### Approved vocabulary exception

In the Off-Duty Dancing Bull Guard's “Had much to drink?” conversation, retain “coward” in “...ard. Terrible coward around dogs. Scare the milk out of me.” The split “A cow...” / “...ard” joke depends on its pronunciation. The bull-exclusive “cow-herd” rule continues to apply everywhere else.
