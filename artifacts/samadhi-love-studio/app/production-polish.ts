/** Production quality asked of every song, on both engines, when it fits their limits. */
export const productionPolish = "Polished professional mix and master, punchy well-grooved drums, full balanced arrangement, strong memorable hook";
/**
 * 18 Dec 2026 (benchmark finding): calm, meditative, ambient and orchestral songs were also asked for
 * "punchy well-grooved drums". They get a gentle polish instead.
 */
export const gentlePolish = "Polished professional mix and master, warm spacious dynamics, gentle balanced arrangement, clear emotional melody";
const gentle = /\b(meditat\w*|healing|ambient|calm\w*|peaceful|lullab\w*|sleep\w*|spa|yoga|breath\w*|orchestra\w*|symphon\w*|cinematic|film score|classical|chamber|piano solo|solo piano|singing bowls?|new age|drone|soundscape)\b/i;
export function polishFor(style: string) {
  return gentle.test(style) ? gentlePolish : productionPolish;
}
