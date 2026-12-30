const EMOJI = String.raw`(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\uFE0F|\u200D|\u20E3)`;
/** An emoji standing where a full stop would be: "mission aa 😅 Panic avvaku". */
const AS_FULL_STOP = new RegExp(String.raw`([\p{L}\p{M}\p{N}])[ \t]*${EMOJI}+[ \t]+(?=[\p{Lu}\p{Script=Telugu}\p{Script=Devanagari}])`, 'gu');
const ANY = new RegExp(`${EMOJI}+`, 'gu');

/**
 * Leaves emoji out of text written by the AI, keeping sentences apart where an emoji was the only thing
 * between them. What the person typed themselves is never changed.
 */
export function withoutEmoji(text: string): string {
  return text
    .replace(AS_FULL_STOP, '$1. ')
    .replace(ANY, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+(?=[.,!?;:](?:\s|$))/g, '')
    .replace(/[ \t]+(?=\n|$)/g, '')
    .trim();
}

/** Most bubbles one reply is shown as. More than this reads as an article, not a chat. */
const MAX_BUBBLES = 3;

/**
 * An AI reply the way a friend would text it: no emoji, no leftover formatting marks, and a new bubble
 * for each separate thought (a blank line in the reply). Works on a half-written reply too.
 */
export function replyBubbles(text: string): string[] {
  const plain = withoutEmoji(text)
    .replace(/\*\*(?=\S)([^*\n]+?)\*\*/g, '$1')
    .replace(/^#{2,6}[ \t]+/gm, '')
    .replace(/[ \t]*—[ \t]*/g, ', ');
  const parts = plain.split(/\n[ \t]*\n\s*/).map((p) => p.trim()).filter(Boolean);
  if (parts.length <= MAX_BUBBLES) return parts;
  return [...parts.slice(0, MAX_BUBBLES - 1), parts.slice(MAX_BUBBLES - 1).join('\n\n')];
}
