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
