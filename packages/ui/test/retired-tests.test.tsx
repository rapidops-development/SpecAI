// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RequirementRow } from '../src/components/RequirementRow.tsx'
import { SpecProvider } from '../src/components/SpecContext.tsx'
import { RequirementPage } from '../src/pages/RequirementPage.tsx'
import type { IndexedRequirement, SpecIndex, Status } from '../src/types.ts'

// Built by hand: the CLI's index builder reads the schema from disk, which jsdom cannot.
const id = 'LOAN-001'
const testId = (n: number) => `${id}-T${n}`

/** An index holding one requirement, whose tests have the given statuses; `linked` are the test IDs code names. */
function library(status: Status, tests: Status[], linked: string[] = []) {
  const req = {
    id, status, title: 'Borrow a copy', statement: 'The service shall lend a copy.', area: 'loans', file: `loans/${id}.yaml`, hash: '',
    tests: tests.map((s, i) => ({ id: testId(i + 1), title: `Case ${i + 1}`, status: s, level: 'unit', when: 'It runs', then: ['It works'] })),
  } as unknown as IndexedRequirement
  const links = Object.fromEntries(linked.map((l) => [l, [{ testId: l, file: 'web/loan.test.ts', line: 7, framework: 'vitest' }]]))
  const index = {
    name: 'Library', config: null, requirements: [req], terms: [], termIndex: {}, backlinks: {}, children: {}, diagnostics: [],
    areas: [{ folder: 'loans', name: 'Loans', prefix: 'LOAN', file: 'loans/area.yaml', requirementIds: [id] }],
    trace: { links, coverage: { [id]: 'uncovered' }, implementation: { [id]: 'implemented' }, implementations: { [id]: [] } },
  } as unknown as SpecIndex
  return { req, index }
}

const showPage = ({ index }: ReturnType<typeof library>) => render(<SpecProvider index={index}><RequirementPage id={id} /></SpecProvider>)
const showRow = ({ index, req }: ReturnType<typeof library>) => render(<SpecProvider index={index}><ul><RequirementRow req={req} /></ul></SpecProvider>)
const warnings = () => screen.queryAllByText(/^No test code names/).map((p) => p.textContent)

beforeEach(() => vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('test definitions no longer wanted', () => {
  it('[UI-038-T1] warns only about the wanted test definition no test code names', () => {
    showPage(library('proposed', ['proposed', 'deprecated', 'removed']))
    expect(warnings()).toEqual([`No test code names ${testId(1)} yet.`])
  })

  it('[UI-038-T2] does not warn about the test definitions of a deprecated requirement', () => {
    showPage(library('deprecated', ['proposed']))
    expect(screen.getByText('Case 1')).toBeTruthy()
    expect(warnings()).toEqual([])
  })

  it('[UI-038-T5] does not colour the count of a deprecated requirement as a warning', () => {
    showRow(library('deprecated', ['proposed']))
    expect(screen.getByText('0 of 1 test in code').className).not.toContain('text-warn')
  })

  it('[UI-038-T3] leaves deprecated test definitions out of the count in a list', () => {
    showRow(library('proposed', ['proposed', 'deprecated'], [testId(1)]))
    expect(screen.getByText('1 of 1 test in code').className).not.toContain('text-warn')
  })

  it('[UI-038-T6] says a requirement with only deprecated test definitions has no current tests', () => {
    showRow(library('proposed', ['deprecated']))
    expect(screen.getByText('No current tests')).toBeTruthy()
  })

  it('[UI-038-T4] still shows the test code that names a deprecated test definition', () => {
    showPage(library('proposed', ['deprecated'], [testId(1)]))
    expect(screen.getByText('web/loan.test.ts:7')).toBeTruthy()
  })
})
