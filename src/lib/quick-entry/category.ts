import { cleanDescription, foldSameLength } from "./parse";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * A message may name one of the user's categories among the description
 * words ("Galeto Lazer", or "Cobasi ração\nPets"). That word picks the
 * category and leaves the description. Longest names win ("Cuidados
 * pessoais" before "Cuidados"); a description that is only the category
 * name is kept as is.
 */
export function takeCategoryName(
  description: string,
  categories: { id: string; name: string }[]
): { description: string; categoryId: string | null } {
  const folded = foldSameLength(description);
  const sorted = [...categories].sort((a, b) => b.name.length - a.name.length);

  for (const category of sorted) {
    const name = foldSameLength(category.name.trim());
    if (name.length < 3) continue;
    const match = new RegExp(String.raw`(^|[\s,;:.-])${escapeRegExp(name)}(?=$|[\s,;:.!?-])`).exec(folded);
    if (!match) continue;

    const start = match.index + match[1].length;
    const end = start + name.length;
    const rest = cleanDescription(`${description.slice(0, start)} ${description.slice(end)}`);
    if (!rest) continue;
    return { description: rest, categoryId: category.id };
  }

  return { description, categoryId: null };
}
