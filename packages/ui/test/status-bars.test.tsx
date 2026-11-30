// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SpecProvider } from '../src/components/SpecContext.tsx'
import { StatusBars } from '../src/components/StatusBars.tsx'
import type { IndexedRequirement, SpecIndex, Status } from '../src/types.ts'

// Built by hand: the CLI's index builder reads the schema from disk, which jsdom cannot.
const test = (id: string, status: Status) => ({ id, title: id, status, level: 'unit', when: 'It runs', then: ['It works'] })
const req = (id: string, status: Status, tests: ReturnType<typeof test>[] = []) =>
  ({ id, status, title: id, statement: 'The service shall do it.', area: 'loans', file: '', hash: '', tests }) as unknown as IndexedRequirement
const index = {
  requirements: [
    req('LOAN-001', 'proposed', [test('LOAN-001-T1', 'proposed'), test('LOAN-001-T2', 'approved')]),
    req('LOAN-002', 'proposed', [test('LOAN-002-T1', 'proposed')]),
    req('LOAN-003', 'proposed', [test('LOAN-003-T1', 'proposed'), test('LOAN-003-T2', 'proposed')]),
    req('LOAN-004', 'deprecated'),
  ],
  terms: [],
  termIndex: {},
} as unknown as SpecIndex

const show = (i: SpecIndex = index) => render(<SpecProvider index={i}><StatusBars /></SpecProvider>)
const legend = (title: string) => within(screen.getByRole('list', { name: `${title} by status` })).getAllByRole('listitem').map((li) => li.textContent)

afterEach(cleanup)

describe('status bars', () => {
  it('[UI-034-T1] splits requirements and test definitions by status', () => {
    show()
    expect(legend('Requirements')).toEqual(['Proposed3', 'Deprecated1'])
    expect(legend('Test definitions')).toEqual(['Proposed4', 'Approved1'])
    const bar = screen.getByRole('img', { name: 'Requirements by status: 3 proposed, 1 deprecated' })
    const grow = [...bar.children].map((part) => (part as HTMLElement).style.flexGrow)
    expect(grow).toEqual(['3', '1'])
    expect((bar.children[0] as HTMLElement).title).toBe('Proposed: 3 of 4 (75%)')
    expect(screen.getByLabelText('5 test definitions').textContent).toBe('5')
  })

  it('[UI-034-T2] opens the list of requirements with a chosen status', () => {
    history.replaceState(null, '', '/glossary')
    show()
    fireEvent.click(within(screen.getByRole('list', { name: 'Requirements by status' })).getByRole('link', { name: /Deprecated/ }))
    expect(location.pathname + location.search).toBe('/?status=deprecated')
  })

  it('[UI-034-T3] leaves out removed requirements and test definitions', () => {
    show({
      ...index,
      requirements: [
        req('LOAN-001', 'proposed', [test('LOAN-001-T1', 'proposed'), test('LOAN-001-T2', 'removed')]),
        req('LOAN-002', 'removed', [test('LOAN-002-T1', 'proposed')]),
        req('LOAN-003', 'deprecated'),
      ],
    } as SpecIndex)
    expect(legend('Requirements')).toEqual(['Proposed1', 'Deprecated1'])
    expect(screen.getByLabelText('2 requirements').textContent).toBe('2')
    expect(legend('Test definitions')).toEqual(['Proposed1'])
    expect(screen.getByLabelText('1 test definition').textContent).toBe('1')
  })
})

describe('code gaps under the status bars', () => {
  const traced = {
    ...index,
    requirements: [
      req('LOAN-001', 'proposed', [test('LOAN-001-T1', 'proposed'), test('LOAN-001-T2', 'approved')]),
      req('LOAN-002', 'approved', [test('LOAN-002-T1', 'proposed')]),
      req('LOAN-003', 'draft'),
      req('LOAN-004', 'deprecated', [test('LOAN-004-T1', 'proposed')]),
    ],
    trace: {
      links: { 'LOAN-001-T1': [{ testId: 'LOAN-001-T1', file: 'a.test.ts', line: 1, framework: 'vitest' }], 'LOAN-001-T2': [], 'LOAN-002-T1': [], 'LOAN-004-T1': [] },
      implementation: { 'LOAN-001': 'implemented', 'LOAN-002': 'planned', 'LOAN-003': 'unimplemented', 'LOAN-004': 'unimplemented' },
    },
  } as unknown as SpecIndex
  const gapLine = (title: string) => within(screen.getByRole('region', { name: title })).getByText('Not implemented in code').parentElement!

  it('[UI-035-T1] counts requirements and test definitions no code names', () => {
    show(traced)
    expect(gapLine('Requirements').textContent).toBe('Not implemented in code2 of 3')
    expect(gapLine('Requirements').title).toBe('2 of 3 requirements not implemented in code')
    expect(gapLine('Test definitions').textContent).toBe('Not implemented in code2 of 3')
    expect(gapLine('Test definitions').title).toBe('2 of 3 test definitions not implemented in code')
  })

  it('[UI-035-T2] opens the list of planned and not implemented requirements', () => {
    history.replaceState(null, '', '/glossary')
    show(traced)
    fireEvent.click(screen.getByRole('link', { name: /Not implemented in code/ }))
    expect(location.pathname + location.search).toBe('/?implementation=planned&implementation=unimplemented')
  })

  it('[UI-035-T3] shows no counts without a trace', () => {
    show()
    expect(screen.queryByText('Not implemented in code')).toBeNull()
  })
})
