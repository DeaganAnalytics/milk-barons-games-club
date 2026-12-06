# Dialogue Guide

Preserve established character personalities, supplied wording, punctuation, portrait identifiers, branching conditions and scripted effects. Use existing registered portraits only.


- Every line Pip speaks in a conversation must appear as a selectable response button with his exact words, even if there is only one option. Selecting it advances straight to the next beat. Keep explicit annotations such as `[Lie]` on the choice.
- Show direction-only dialogue beats in italics with no speaker heading. Keep the heading for spoken lines that also include a direction.
- Use **Continue** for advancing NPC dialogue or narration. Never use it in place of Pip's words or repeat his selected line in the dialogue panel.
- Put exit responses last in every dialogue menu. Mark new exits with `conversationExit: true` and keep conditional topics, including communist choices, above all exits after filtering or shuffling.
- Author new Pip lines as response choices. Existing `speaker: 'Pip'` beats use the shared conversion to buttons. Do not add more such placements or embed a literal `Pip:` prefix in dialogue text.
- Run `npm test` for the source scan and check the affected conversation in the browser when changing dialogue presentation.


## Attribute checks and ideology

- Combined attribute checks should generally involve no more than two attributes. Independent consequences, such as Might affecting assault damage after an Eloquence check, are permitted.
- Skills and behaviour should generally matter more than political beliefs. Ideological appeals should generally be less effective at practical objectives than appropriate attributes or behaviour, except where the recipient is ideologically aligned or the appeal is thematically appropriate.
- Ideological options primarily develop Pip's character, provide humour and establish political identity.
