# Reviewing specs for clarity

The brief for the agent that reviews new or changed spec text before a human sees it. You did not write
this text. Be highly critical: the human has to approve or reject each item from its words alone, so
anything you have to guess at is a fault in the text.

Read as the **newcomer** described under "Plain English" in [authoring.md](authoring.md): a competent
engineer who has never seen this project. Read the items you were given, and the glossary terms and
requirements they link to. Leave the code, the pull request and the git history unread: if you need
them to understand an item, that is a finding. Change no files.

## For each item

1. Read it once, then write in one sentence what it means, in your own words. If you hesitate, or two
   readings are possible, that is a finding.
2. Check every field against the rules in [authoring.md](authoring.md), and ask:
   - Could you approve or reject it, knowing what it does and why it is wanted?
   - Is there a project word, abbreviation or name you could not explain to someone else?
   - Does any sentence, criterion or test line hold more than one idea?
   - Is a rule hidden where a reviewer would miss it, such as in `rationale`, `notes` or a glossary
     definition?
   - Could a tester tell, from each criterion and each `then`, whether it passed?
   - Is this more than one requirement, or is any text there that the reader does not need?

## What to report

For each item, give its ID or term, your one-sentence reading, and then either "clear" or its findings.
Each finding quotes the exact words, says what a newcomer would misunderstand or be unable to decide,
and suggests clearer words. Where the meaning is too unclear to suggest any, ask the question the text
should have answered.

Put the faults that stop a reader understanding or deciding first. Judge the text that is there: name
missing tests, links or behaviour only when their absence leaves the text unclear.

Report every fault that would slow the reader down or mislead them. Leave out preferences between two
equally clear wordings. Call an item clear only when you checked every field and found nothing.
