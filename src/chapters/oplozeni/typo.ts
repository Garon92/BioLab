/** Rozsah jako „50–60 µm“ nebo „6.–7. týden“ se nesmí zalomit u pomlčky (spojovač slov kolem ní). */
export function keepRange(text: string): string {
  return text.replace(/–/g, '⁠–⁠');
}
