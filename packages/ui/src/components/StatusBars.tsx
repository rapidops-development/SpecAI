import { statusOrder } from '../lib/filters.ts'
import { Link } from '../router.tsx'
import type { SpecIndex, Status } from '../types.ts'
import { useSpec } from './SpecContext.tsx'

const labels: Record<string, string> = { draft: 'Draft', proposed: 'Proposed', approved: 'Approved', deprecated: 'Deprecated', removed: 'Removed' }

/** A status's fill: its colour, hatched for deprecated so it never relies on colour alone beside draft. */
const fill = (status: string) =>
  status === 'deprecated'
    ? `repeating-linear-gradient(135deg, var(--s-${status}) 0 2px, transparent 2px 4px), color-mix(in srgb, var(--s-${status}) 35%, transparent)`
    : `var(--s-${status})`

/** How many items have each status, in status order, leaving out statuses no item has. */
export function statusCounts(statuses: Status[]): { status: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const s of statuses) counts.set(s, (counts.get(s) ?? 0) + 1)
  return statusOrder.filter((s) => counts.has(s)).map((status) => ({ status, count: counts.get(status)! }))
}

/** One bar's count of items with no code, out of the items that could have code. */
export interface CodeGap {
  missing: number
  of: number
}

const live = (s: Status) => s !== 'deprecated' && s !== 'removed'

/**
 * How many requirements no implementation annotation names, and how many test definitions no test code
 * names, out of those neither deprecated nor removed (nor under a deprecated or removed requirement).
 * Undefined without a trace, since the UI cannot know.
 */
// SpecAI: UI-035
export function codeGaps(index: SpecIndex): { requirements: CodeGap; tests: CodeGap } | undefined {
  const trace = index.trace
  if (!trace) return undefined
  const requirements = index.requirements.filter((r) => live(r.status))
  const tests = requirements.flatMap((r) => (r.tests ?? []).filter((t) => live(t.status)))
  return {
    requirements: { missing: requirements.filter((r) => trace.implementation[r.id] !== 'implemented').length, of: requirements.length },
    tests: { missing: tests.filter((t) => !trace.links[t.id]?.length).length, of: tests.length },
  }
}

/**
 * The navigation's two bars: requirements and test definitions, split by status. Removed items are
 * left out, and so are the test definitions of a removed requirement.
 */
// SpecAI: UI-034
export function StatusBars() {
  const { index } = useSpec()
  const requirements = index.requirements.filter((r) => r.status !== 'removed')
  const tests = requirements.flatMap((r) => (r.tests ?? []).map((t) => t.status)).filter((s) => s !== 'removed')
  const gaps = codeGaps(index)
  return (
    <div className="space-y-4 px-2" data-no-preview>
      <StatusBar title="Requirements" noun={['requirement', 'requirements']} counts={statusCounts(requirements.map((r) => r.status))} link={(s) => `/?status=${s}`} gap={gaps?.requirements} gapLink="/?implementation=planned&implementation=unimplemented" />
      <StatusBar title="Test definitions" noun={['test definition', 'test definitions']} counts={statusCounts(tests)} gap={gaps?.tests} />
    </div>
  )
}

function StatusBar(props: {
  title: string
  noun: [string, string]
  counts: { status: string; count: number }[]
  link?: (status: string) => string
  gap?: CodeGap
  gapLink?: string
}) {
  const { title, noun, counts, link, gap, gapLink } = props
  const total = counts.reduce((n, c) => n + c.count, 0)
  const describe = (c: { status: string; count: number }) => `${labels[c.status]}: ${c.count} of ${total} (${Math.round((c.count / total) * 100)}%)`
  const summary = `${title} by status: ${counts.map((c) => `${c.count} ${labels[c.status].toLowerCase()}`).join(', ')}`
  return (
    <section aria-label={title}>
      <h2 className="text-muted flex items-baseline justify-between text-xs font-semibold">
        {title}
        <span className="font-normal tabular-nums" aria-label={total === 1 ? `1 ${noun[0]}` : `${total} ${noun[1]}`}>{total}</span>
      </h2>
      {total === 0 ? (
        <p className="text-muted mt-1 text-xs">None yet.</p>
      ) : (
        <>
          <div role="img" aria-label={summary} className="mt-1.5 flex h-2 gap-0.5 overflow-hidden rounded">
            {counts.map((c) => {
              const segment = { className: 'h-full min-w-0.5 first:rounded-l last:rounded-r', style: { flexGrow: c.count, flexBasis: 0, background: fill(c.status) }, title: describe(c) }
              return link ? <Link key={c.status} href={link(c.status)} aria-hidden tabIndex={-1} {...segment} /> : <span key={c.status} {...segment} />
            })}
          </div>
          <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs" aria-label={`${title} by status`}>
            {counts.map((c) => {
              const inner = (
                <>
                  <span aria-hidden className="inline-block size-2 rounded-sm" style={{ background: fill(c.status) }} />
                  <span>{labels[c.status]}</span>
                  <span className="text-muted tabular-nums">{c.count}</span>
                </>
              )
              return (
                <li key={c.status}>
                  {link ? (
                    <Link href={link(c.status)} className="hover:text-ink text-ink inline-flex items-center gap-1 hover:underline" title={describe(c)}>{inner}</Link>
                  ) : (
                    <span className="text-ink inline-flex items-center gap-1" title={describe(c)}>{inner}</span>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
      {gap && <GapLine noun={noun} gap={gap} link={gapLink} />}
    </section>
  )
}

/** The line under a bar counting its items with no code, such as "Not implemented in code 4 of 20". */
// SpecAI: UI-035
function GapLine(props: { noun: [string, string]; gap: CodeGap; link?: string }) {
  const { noun, gap, link } = props
  const label = `${gap.missing} of ${gap.of} ${gap.of === 1 ? noun[0] : noun[1]} not implemented in code`
  const inner = (
    <>
      <span>Not implemented in code</span>
      <span className={`tabular-nums ${gap.missing > 0 ? 'text-warn' : 'text-muted'}`}>
        {gap.missing} <span className="text-muted">of {gap.of}</span>
      </span>
    </>
  )
  const className = 'text-ink mt-1 flex items-baseline justify-between gap-2 text-xs'
  return link ? (
    <Link href={link} className={`${className} hover:underline`} title={label}>{inner}</Link>
  ) : (
    <p className={className} title={label}>{inner}</p>
  )
}
