// "1 release", "2 releases" — for printed facts (stub meta, labels).
export function plural(count: number, word: string, pluralWord = `${word}s`): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? word : pluralWord}`;
}
