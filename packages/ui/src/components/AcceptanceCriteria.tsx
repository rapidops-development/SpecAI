import { Markdown } from './Markdown.tsx'

/** A requirement's acceptance criteria as a list. A criterion that holds a table shows no bullet. */
// SpecAI: UI-036
export function AcceptanceCriteria({ criteria, className = '' }: { criteria: string[]; className?: string }) {
  return (
    <ul className={`list-disc ${className}`}>
      {criteria.map((c, i) => <li key={i} className="has-[table]:list-none"><Markdown source={c} /></li>)}
    </ul>
  )
}
