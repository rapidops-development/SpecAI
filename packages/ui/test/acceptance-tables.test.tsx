// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { FieldInput } from '../src/components/forms/FieldInput.tsx'
import { SpecProvider } from '../src/components/SpecContext.tsx'
import { RequirementPage } from '../src/pages/RequirementPage.tsx'
import type { SpecIndex } from '../src/types.ts'

// Built by hand: the CLI's index builder reads the schema from disk, which jsdom cannot.
const index = (acceptance: string[]) =>
  ({
    requirements: [{ id: 'LOAN-001', title: 'Refusals', status: 'proposed', statement: 'The service shall refuse it.', acceptance, area: 'loans', file: 'loans/LOAN-001.yaml', hash: '' }],
    terms: [{ term: 'Member', slug: 'member', definition: 'A person who may borrow.', file: 'glossary/member.yaml', hash: '' }],
    termIndex: { member: 'member' },
    areas: [],
    backlinks: {},
    children: {},
    diagnostics: [],
  }) as unknown as SpecIndex

const show = (acceptance: string[]) => render(<SpecProvider index={index(acceptance)}><RequirementPage id="LOAN-001" search="" /></SpecProvider>)
const cells = () => within(screen.getByRole('table')).getAllByRole('cell')

const table = '| What is wrong | Response |\n|---|---|\n| The copy is on loan | 409 |\n| The copy is unknown | 404 |'

let held: unknown
const saved = () => held
function Form() {
  const [value, setValue] = useState<unknown>([table])
  held = value
  return <FieldInput field={{ key: 'acceptance', label: 'Acceptance criteria', kind: 'markdownList', required: false }} value={value} onChange={setValue} />
}
const showForm = () => render(<SpecProvider index={index([])}><Form /></SpecProvider>)

afterEach(cleanup)

describe('tables in acceptance criteria', () => {
  it('[UI-036-T1] shows a table beside a criterion that is a sentence', () => {
    show(['A refused request creates no loan.', table])
    expect(screen.getByText('A refused request creates no loan.').closest('li')).toBeTruthy()
    expect(within(screen.getByRole('table')).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['What is wrong', 'Response'])
    expect(cells().map((c) => c.textContent)).toEqual(['The copy is on loan', '409', 'The copy is unknown', '404'])
  })

  it('[UI-036-T2] keeps a link with display text in its cell', () => {
    show(['| Who | Response |\n|---|---|\n| [[member|A member]] | 409 |'])
    expect(within(cells()[0]).getByRole('link', { name: 'A member' }).getAttribute('href')).toBe('/g/member')
    expect(cells().map((c) => c.textContent)).toEqual(['A member', '409'])
  })

  it('[UI-037-T1] keeps line breaks when a table is edited', () => {
    showForm()
    const box = screen.getByRole('textbox', { name: 'Acceptance criteria 1' }) as HTMLTextAreaElement
    fireEvent.change(box, { target: { value: `${box.value}\n| The copy is reserved | 409 |` } })
    expect(box.value).toBe(`${table}\n| The copy is reserved | 409 |`)
    expect(saved()).toEqual([`${table}\n| The copy is reserved | 409 |`])
  })

  it('[UI-017-T1] previews a table while editing', () => {
    showForm()
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    expect(cells()).toHaveLength(4)
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})
