/** The brief as the member reads it: what Hestia will do, apart from the details that it gives to the site. */
export interface ReadBrief {
  task: string;
  details: { label: string; value: string }[];
}

const DETAILS = /^\s*details for forms:?\s*$/im;

export function readBrief(brief: string): ReadBrief {
  const [task, details = ''] = brief.split(DETAILS);
  return {
    task: task.trim(),
    details: details.split('\n').filter((line) => line.trim()).map((line) => {
      const [label, ...value] = line.replace(/^[-•*]\s*/, '').split(':');
      return value.length ? { label: label.trim(), value: value.join(':').trim() } : { label: '', value: line.trim() };
    }),
  };
}

/** "They’ll get your postcode, address and email." */
export function sharedLine({ details }: ReadBrief): string | null {
  const names = details.map(({ label }) => label && label.charAt(0).toLowerCase() + label.slice(1));
  if (names.length === 0) return null;
  if (names.some((name) => !name) || names.length > 6) return 'They’ll get only the details that the site needs.';
  return `They’ll get your ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}.`;
}
