/** "1 day", "2 days", "1 check-in", "3 check-ins". */
export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}
