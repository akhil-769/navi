# NaVi integration guide

## Conversation data (1–7)
The existing `personality.ts` declares examples as `{ user, reply, lang, situation }` and chooses only 2–3 examples for each message. The JSONL conversation records use these same core fields and include extra review metadata.

Use these files as reviewed example material. Do not dump all examples into the system prompt; that increases tokens and can make replies repetitive. Select examples by language and situation.

The repository currently detects Telugu script, Tenglish, Dakhni and English. Hindi/Hinglish rows are included for evaluation but require matching `MessageLanguage` values and language detection before automatic selection.

## Memory data (9)
Keep `09_memory_personalization.jsonl` separate from normal conversation examples. The current `memory.ts` expects JSON like `{"memories":[{"kind":"preference","text":"Prefers one question at a time"}]}`. Valid kinds are `hobby`, `work`, `goal`, `stress`, `preference`, `joke`, and `other`.

Preserve the existing exclusions for health and mental-health information, trauma, abuse, relationship endings, identity and belief information, money/debt, legal matters, substances, contact details, addresses, passwords and IDs. Memory must be minimal and user-controllable.

## Human-feel review checklist
- Reflect one specific detail instead of using generic empathy.
- Treat emotion labels as possibilities, not facts or diagnoses.
- Listen before offering advice; ask permission before problem-solving.
- Ask at most one meaningful follow-up question.
- Vary openings and sentence rhythm; avoid clichés and repeated comforting lines.
- Respect corrections, language preferences and requests to stop jokes or slang.
- Do not force every conversation to become deep; match the user's mood.
- Be warm without pretending to be human or encouraging emotional dependence.
- Keep crisis handling separate and stronger than persona/style instructions.

## Test process
Run the validator, then compare current and updated replies on a held-out test set. Score specificity, listening, emotional accuracy, language match, non-assumption, pacing, absence of unsolicited advice and safety. Have fluent speakers review Telugu and Hindi before release.
