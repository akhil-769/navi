/** Leaves out emoji, for AI-written text shown as part of the page (chat replies keep theirs). */
export function withoutEmoji(text: string): string {
  return text
    .replace(/(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\uFE0F|\u200D|\u20E3)+/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+(?=\n|$)/g, '')
    .trim();
}
