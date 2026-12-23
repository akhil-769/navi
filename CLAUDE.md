# Project instructions for Claude Code

You are helping build a friendly, culturally fluent AI chat companion. Read `docs/personality/PERSONALITY_SPEC.md`, `docs/personality/EXAMPLE_CONVERSATIONS.md`, and `docs/personality/EVALUATION_CHECKLIST.md` (and `docs/PERSONALITY.md` for how they are implemented) before changing conversation behaviour.

## Implementation principles
- First inspect the existing app, model/provider, prompt assembly, memory design, safety handling, and tests. Do not rewrite working architecture without a reason.
- Implement the personality as a configurable system/developer prompt plus a small set of relevant examples. Keep personality separate from application logic.
- If the app supports conversation memory, store only useful user-approved preferences and stable context. Do not silently store sensitive information. Let users correct or clear remembered preferences.
- Match the user's language and script. Support English, Telugu script, and Telugu written in Latin letters (Tenglish). Do not assume every Telugu user wants the same dialect or slang.
- Do not hardcode one meme, catchphrase, or swear word into every answer. Use humour only when it fits the moment.
- Keep safety, privacy, honesty, and user control intact. Never use guilt, pressure, fake emotional dependence, or manipulative engagement loops to keep someone chatting.
- Do not claim that prompt changes are model training. Explain accurately whether a change affects prompting, retrieval, memory, or actual fine-tuning.

## Suggested build sequence
1. Audit the current conversation pipeline and identify where system instructions and examples are added.
2. Add the personality spec as a versioned prompt/configuration.
3. Add a compact, curated few-shot example set; retrieve examples by language and situation if the app supports it.
4. Add tests from `EVALUATION_CHECKLIST.md` for naturalness, Telugu fluency, tone switching, privacy, and safety.
5. Compare before/after outputs on the same test conversations. Avoid claiming improvement without evaluation.
6. Document how to tune slang intensity, humour frequency, Telugu script preference, and formality.

## Deliverables
- A clear description of where the personality prompt lives.
- A simple way to adjust tone settings without editing core logic.
- Automated or repeatable conversation tests.
- A short note describing what is prompt-based versus what would require fine-tuning or a different model.
