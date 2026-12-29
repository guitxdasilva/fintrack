import { fold } from "./fold";

export interface CategoryRuleLike {
  pattern: string;
  categoryId: string;
}

/** "Bourbon Shopping!" → "bourbon"-style pattern: folded words joined by one space. */
export function normalizePattern(text: string): string {
  return fold(text)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * The learned rule whose words appear in the description (as whole words),
 * the longest pattern winning ("posto shell" over "posto").
 */
export function matchRule<T extends CategoryRuleLike>(description: string, rules: T[]): T | null {
  const text = ` ${normalizePattern(description)} `;
  let best: T | null = null;
  for (const rule of rules) {
    if (!rule.pattern || !text.includes(` ${rule.pattern} `)) continue;
    if (!best || rule.pattern.length > best.pattern.length) best = rule;
  }
  return best;
}
