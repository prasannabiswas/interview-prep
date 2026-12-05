export function normalize(text: string) {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Every word of the query must appear somewhere in the text, in any order. */
export function matchesQuery(searchText: string, query: string) {
  const words = normalize(query).split(' ').filter(Boolean);
  return words.every((word) => searchText.includes(word));
}
