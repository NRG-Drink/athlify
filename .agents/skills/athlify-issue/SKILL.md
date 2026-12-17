---
name: athlify-issue
description: >
  Create a concise GitHub issue in NRG-Drink/athlify with a goal,
  description, and acceptance criteria. Use when asked to create or add
  an issue for this repository.
disable-model-invocation: true
---

# Create an Athlify issue

The explicit skill invocation confirms creating the issue. Keep the issue
simple and useful as input for future AI-assisted work.

## Workflow

1. Derive a short, specific title from the request. Write issue titles and
   bodies in English, regardless of the request's language, unless the user
   explicitly asks for another language. Use this body structure:

   ```markdown
   ## Goal
   <intended outcome>

   ## Description
   <brief scope and context>

   ## Acceptance criteria
   - <observable outcome>
   ```

2. Keep acceptance criteria observable and limited to what the user asked
   for. Do not invent implementation details, milestones, or extra scope.
3. Use metadata when it improves triage:
   - Check available repository labels with `gh label list --repo
     NRG-Drink/athlify`. Apply only existing labels that directly fit the
     issue; do not add labels just to fill a slot.
   - When GitHub issue types are enabled, choose an existing type only when
     it clearly matches the request. Check the available types with the
     repository's `issueTypes` GraphQL field. Omit the type rather than
     guessing if there is no clear match.
4. Create the issue with `gh issue create --repo NRG-Drink/athlify
   --project "Plan" --milestone "2_Work"`, passing the title and body, plus
   `--label` when appropriate. Add `--assignee` only when the user explicitly
   asks for an assignee. For "assign it to me", resolve the authenticated
   GitHub user rather than guessing a username. If a type was selected, set
   it after creation with the GraphQL `updateIssue` mutation and its
   `issueTypeId`; `gh issue create` does not accept `--type`.
5. Verify the created issue with `gh issue view <number> --repo
   NRG-Drink/athlify --json title,body,labels,issueType,assignees,milestone,projectItems,url`
   and confirm it is linked to the `Plan` project and assigned to milestone
   `2_Work`.
6. Return the issue URL and briefly confirm the assignment state.

If GitHub CLI authentication or repository access fails, report the error
instead of claiming the issue was created.
