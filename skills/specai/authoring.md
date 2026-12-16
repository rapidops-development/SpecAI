# Authoring SpecAI specs

The rules for writing spec files, for SpecAI version 0.2. `<specai> validate` checks the mechanical
ones; the rest are judgement, and the human reviews them.

## Layout and IDs

```
specs/
  specai.yaml          # version, areas, components
  glossary/<slug>.yaml # one glossary term per file
  <area>/area.yaml     # the area's prefix, name and overview
  <area>/<ID>.yaml     # one requirement per file, named by its ID
```

- A new requirement takes the next number in its area, counting deprecated and removed ones:
  after `LOAN-007`, the next is `LOAN-008`. IDs are never reused or renumbered.
- A test definition's ID is its requirement's ID plus `-Tn`, numbered from the highest `n` in that
  requirement.
- `components` take names listed in `specai.yaml`. A new component is a change to `specai.yaml` the
  human agrees to.

## Plain English

Write every text field for a **newcomer**: a competent engineer who has never seen this project. They
know general engineering, such as HTTP, databases and message queues. They do not know the project's
own words, its code, or every open source tool it uses. They open one item on its own and have to
decide whether to approve it.

- Put the main point first, then the detail.
- Use short sentences with everyday words, and say who or what acts: "the lending service refuses the
  loan", not "refusal occurs".
- Give each sentence one idea. Turn a run of conditions into a list.
- Name the thing again when "it" or "this" could mean two things.
- Use the same word for the same thing throughout, and link the project's own words to the
  [glossary](#glossary-terms).
- Describe what a person or another system would observe. Keep class names, internal steps and
  implementation detail out, unless the reader needs them to decide.
- Link an open source tool to its official site or documentation instead of explaining it, the first
  time a Markdown field names it. When the project uses the tool in a way the reader must know, say
  that in plain words beside the link. Statements and test text cannot hold web links: name the
  behaviour there, and put the tool and its link in `rationale` or `notes`.

Length guides, in words. Text over its guide usually holds a second idea: split it or cut it. Go over
when the shorter version would be harder to understand.

| Text | Guide |
|---|---|
| `statement` | 20 |
| one `acceptance` criterion | 25 |
| `rationale` | 100 |
| glossary `definition` | 60 |

### Example

Hard to read: four conditions and two separate rules in one sentence, and a rationale that starts with
the mechanism.

```yaml
statement: >-
  If a loan is requested for a copy that is not known to the lending service, or that is already on
  loan or is reserved for another member, or by a member with an overdue loan, then the lending service
  shall refuse it, saying why, and save nothing.
rationale: |
  The check runs in the same transaction as the insert, so concurrent requests are serialised.
```

Clear: one rule in the statement, with each case on its own line and the reason first.

```yaml
title: Only an available copy can be borrowed
statement: The lending service shall lend a [[copy]] only when that copy is available.
acceptance:
  - A copy the lending service does not know is not available.
  - A copy is not available while it is on [[loan]].
  - A copy is not available while it is reserved for another [[member]].
  - When two members request the same copy at once, only one of them gets it.
  - A request for a copy that is not available is refused, with the reason.
  - A refused request creates no loan.
rationale: |
  Without this rule, two members could be promised the same copy.
notes: |
  The availability check and the new loan share one database transaction, so that two requests at once
  cannot both succeed.
```

The rule about overdue loans has its own reason and could be approved or rejected separately, so it
becomes its own requirement: "While a member has an overdue loan, the lending service shall refuse
that member new loans."

## Requirements

A requirement is one **testable** statement of behaviour the software should have now. History,
decisions and plans live elsewhere; the specs are the current desired state.

| Field | What to write |
|---|---|
| `title` | a few words naming the behaviour |
| `statement` | the main rule, as one sentence in an EARS pattern (below) |
| `rationale` | why the behaviour is wanted, in Markdown: first the problem it prevents or the benefit it gives, as a person would notice it, then any alternative rejected and why |
| `acceptance` | the cases, limits and exceptions of the statement, in Markdown, one checkable fact per line; when several cases share the same facts, such as each refusal and its response, one criterion can be a [table](#tables) |
| `notes` | anything else a reader needs, in Markdown, such as how it works |
| `tags` | lowercase-hyphenated labels for grouping |
| `components` | where the behaviour is implemented |
| `parent` | the requirement this one refines, when it breaks a larger one down |
| `related` | requirements a reader should look at alongside this one |
| `issues` | issues tracking work still to do to build it, as `owner/repo#number` or a URL; not prose in `notes` |

### Statements in EARS

Write the statement as one sentence with one "shall", in the pattern that fits:

| Pattern | Form |
|---|---|
| Always | The `<system>` shall `<response>`. |
| Event | When `<trigger>`, the `<system>` shall `<response>`. |
| State | While `<state>`, the `<system>` shall `<response>`. |
| Unwanted | If `<condition>`, then the `<system>` shall `<response>`. |
| Optional | Where `<feature is included>`, the `<system>` shall `<response>`. |

- Name the system or component that acts: "the loans service", "the catalogue UI".
- Make the response observable: a value, a message, a state a test can check.
- Use at most one trigger or condition before "shall". Put further conditions, cases and exceptions in
  `acceptance`, one per line.
- One behaviour per requirement. Split a requirement when a reviewer could approve one part and reject
  the other, or when its parts exist for different reasons. The main rule keeps the ID and the other
  part takes a new one. Write the other part's test definitions under its new ID, and set the old ones
  to `deprecated`. Different cases of one rule stay together, as acceptance criteria.
- "Shall" states what is wanted; "should" and "may" leave the reader guessing, so pick: wanted, or
  not in the spec.

## Test definitions

A test definition describes one check of its requirement, as prose a human reviews. It verifies only
the requirement it sits in.

A requirement may have many test definitions; each test definition is implemented by exactly one test,
and each test implements exactly one test definition. A parameterised test (`[Theory]`, `@pytest.mark.parametrize`, `it.each`)
counts as one test. `<specai> trace` fails when test code breaks this.

| Field | What to write |
|---|---|
| `title` | the case, such as "Sixth loan is refused" |
| `level` | `unit`, `integration`, `e2e` or `manual`: the cheapest level that can observe the behaviour |
| `given` | preconditions, one per line |
| `when` | the one action, naming who or what does it |
| `then` | expected outcomes, one per line, each one a test can assert |
| `notes` | anything else, in Markdown; not the test's name or file, which trace works out |

- Cover the requirement: its main case first, then each unwanted or boundary case its statement or
  acceptance criteria name.
- Name things in full and use realistic values, so each line makes sense without the others: "The
  member borrows a third copy", not "It is done again".
- One action and one case per test definition. Cases that differ only in their input values and have the
  same outcome may share one, implemented as a parameterised test.
- Write domain words, not code: "a member with five open loans", not `new Member { Loans = 5 }`.
- When a change must leave other behaviour as it is, that behaviour's own requirement and its tests
  already guard it. Link the requirement in `related`, and add a test definition there if it has none.
- Test code that implements it names its ID: `[Trait("SpecAI", "LOAN-042-T1")]` in xUnit;
  `@pytest.mark.specai("LOAN-042-T1")` in pytest; `it('[LOAN-042-T1] …')` in Vitest, the ID in
  square brackets in the test name.
- Split a test that checks two definitions into two tests. Shared setup through fixtures or helpers is
  fine.
- Give a second test of the same case its own definition, or delete it as a true duplicate.
- Don't record a test's name or file in `notes`; trace derives it.

## Implementation annotations

Code names the requirements it implements in a comment whose text starts with `SpecAI:`, so trace
can report each requirement as implemented, and `impact` can list the requirements a change touches.

```csharp
// SpecAI: LOAN-001, LOAN-002
public LoanResult Borrow(Member member, Copy copy) { … }
```

- Put it directly above the declaration that carries the behaviour: the handler, policy, validator,
  component or configuration key, not every caller. At the top of a file, before any code, it covers
  the whole file.
- Any comment syntax works: `//`, `#`, `--`, `/* */`, `<!-- -->`.
- Name requirement IDs only, separated by commas, never test definition IDs. A requirement may be
  implemented in several places, and one declaration may implement several requirements.
- Annotate only in a component the requirement lists in `components`; trace counts no others.
- Not in test files or documentation: trace ignores them there.
- Don't write file paths or "Implemented by" notes into spec files; the annotations replace them.

A requirement with no annotation is planned when it lists `issues`, and not implemented otherwise.
List the issue when you specify behaviour that is not built yet, and remove it once the issue is
closed.

## Glossary terms

Add a term when a requirement uses a domain word a newcomer could misread, or one the team means
something specific by.

| Field | What to write |
|---|---|
| `term` | the word as written in sentences, in sentence case unless it is a proper name |
| `aliases` | plurals and other spellings links may use |
| `definition` | what it means here, in Markdown; see below |
| `avoid` | words people wrongly use for it; the validator warns when they appear |

Start the definition with one sentence that tells a newcomer what the thing is, and that makes sense
without following any links. Add an example, or how the term differs from one it is easily confused
with, when that helps. The definition says what the word means; a rule the software must follow is a
requirement, so write it there and link to it.

- Hard to read: "A [[loan]] state entered on due-date expiry, which blocks issue until cleared."
- Clear: "A [[loan]] that has not been returned by its due date. For example, a copy due on Monday is
  overdue from Tuesday."

The file is named by a slug of the term: `Overdue loan notice` → `glossary/overdue-loan-notice.yaml`.

## Links and Markdown

- Link a glossary term or requirement the first time a statement, rationale or test uses it:
  `[[loan]]`, `[[loan|loans]]`, `[[LOAN-042]]`. Link by the word as it reads in the
  sentence; any name or alias of the term works.
- `rationale`, `acceptance`, `notes`, `definition` and the area `overview` are Markdown. Every other text field is
  plain text plus links.
- Inline code (`` `like this` ``) marks field names, commands, options and literal values, in every
  field including `given`, `when` and `then`: "When `specai validate` runs with `--quiet`".

### Tables

Write a table as a block scalar, with every row starting with `|`:

```yaml
acceptance:
  - A refused request creates no loan.
  - |
    | What is wrong | Response |
    |---|---|
    | The [[copy]] is already on loan | 409 |
    | The lending service does not know the copy | 404 |
```

## YAML

- Start every file with the version its `specai.yaml` declares, quoted, such as `specai: "0.2"`.
- Write text containing `: ` or starting with a backtick, quote or bracket as a block scalar:

  ```yaml
  statement: >-
    When a commit carries a `Co-Authored-By: Claude` trailer, the guard shall reject it.
  rationale: |
    First paragraph.

    Second paragraph.
  ```

- Plain data only: no anchors, aliases or tags.
- Keep comments and the existing key order when editing a file.

## Statuses

| Status | When you set it |
|---|---|
| `draft` | you are part-way through and the item is not ready for review |
| `proposed` | anything you added or changed, ready for review |
| `deprecated` | the behaviour is no longer wanted; the file and ID stay |

`approved` and `removed` are the human's. Changing the text of an approved item makes it `proposed`
again.
