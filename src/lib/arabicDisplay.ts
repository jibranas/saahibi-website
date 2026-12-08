/**
 * Prepare Quranic Arabic for rendering in QPC Uthmanic Hafs.
 * Mirrors saahibi-app/utils/arabicDisplay.js.
 *
 * The Madinah/Uthmani encoding uses a few Quran Complex codepoints that many
 * font stacks (including QPC Hafs) fail to attach as combining marks, which
 * draws a dotted-circle placeholder instead. Map those marks to the
 * widely-supported visual equivalents.
 */
export function forArabicDisplay(text: string): string {
  if (!text) return text;
  return (
    text
      // Tatweel before a superscript alif (مَـٰنِ) pushes the next letter's
      // kasra out beside it like a comma; this font wants مَٰنِ.
      .replace(/\u0640\u0670/g, "\u0670")
      // Small high rounded / rectangular zero → ordinary sukun
      .replace(/\u06DF/g, "\u0652")
      .replace(/\u06E0/g, "\u0652")
      // Iqlab: tanween before a ب carries a small meem (كَافِرٍۭ, ءَايَٰتٌۢ).
      // QPC Hafs stacks it on top of the full tanween and it only means
      // anything next to the following word, so drop it.
      .replace(/([\u064B-\u064D])[\u06E2\u06ED]/g, "$1")
      // Ibrahim is stored as إِبْرَٰهِۦم: a superscript alif and a small yeh.
      // This font does not join those marks, so the heh splits away from the
      // meem. Spell both long vowels as ordinary letters.
      .replace(
        /\u0631\u064E\u0670\u0647\u0650\u06E6\u0645/g,
        "\u0631\u064E\u0627\u0647\u0650\u064A\u0645"
      )
  );
}
