// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { RequirementRow } from '../src/components/RequirementRow.tsx'
import { SpecProvider } from '../src/components/SpecContext.tsx'
import { Implementation } from '../src/pages/RequirementPage.tsx'
import type { IndexedRequirement, SpecIndex, Status } from '../src/types.ts'

const req = { id: 'LOAN-001', title: 'Loan limit' } as IndexedRequirement
const index = (implementations?: Record<string, { requirementId: string; file: string; line: number }[]>) =>
  ({ requirements: [], terms: [], termIndex: {}, trace: implementations && { implementations } }) as unknown as SpecIndex
const show = (i: SpecIndex, r = req) => render(<SpecProvider index={i}><Implementation req={r} /></SpecProvider>)

afterEach(cleanup)

describe('implementing code on a requirement page', () => {
  it('[UI-019-T2] lists where code implements a requirement, or says none does', () => {
    show(index({ 'LOAN-001': [{ requirementId: 'LOAN-001', file: 'Library.API/src/Loans.cs', line: 3 }] }))
    expect(screen.getByText('Library.API/src/Loans.cs:3')).toBeTruthy()
    cleanup()
    show(index({ 'LOAN-001': [] }))
    expect(screen.getByText(/No code names LOAN-001 yet/)).toBeTruthy()
  })

  it('[UI-019-T3] says nothing of missing code for a deprecated or removed requirement', () => {
    for (const status of ['deprecated', 'removed'] as Status[]) {
      const { container } = show(index({ 'LOAN-001': [] }), { ...req, status })
      expect(container.innerHTML).toBe('')
      cleanup()
    }
  })

  it('[UI-019-T5] still lists the code that names a deprecated requirement', () => {
    show(index({ 'LOAN-001': [{ requirementId: 'LOAN-001', file: 'Library.API/src/Loans.cs', line: 3 }] }), { ...req, status: 'deprecated' })
    expect(screen.getByText('Library.API/src/Loans.cs:3')).toBeTruthy()
  })

  it('[UI-019-T4] colours not implemented as a warning in a list only while the requirement is wanted', () => {
    const traced = { ...index(), trace: { links: {}, implementation: { 'LOAN-001': 'unimplemented' } } } as unknown as SpecIndex
    const row = (status: Status) =>
      render(<SpecProvider index={traced}><ul><RequirementRow req={{ ...req, status, statement: 'The service shall do it.' }} /></ul></SpecProvider>)
    row('proposed')
    expect(screen.getByText('Not implemented').className).toContain('text-warn')
    cleanup()
    row('deprecated')
    expect(screen.getByText('Not implemented').className).not.toContain('text-warn')
  })

  it('shows nothing when the server did not scan code', () => {
    const { container } = show(index())
    expect(container.innerHTML).toBe('')
  })
})
