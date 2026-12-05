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
   for. Do not invent implementation details, labels, milestones, or extra
   scope.
3. Create the issue with `gh issue create --repo NRG-Drink/athlify`, passing
   the title and body. Add `--assignee` only when the user explicitly asks
   for an assignee. For "assign it to me", resolve the authenticated GitHub
   user rather than guessing a username.
4. Verify the created issue with `gh issue view <number> --repo
   NRG-Drink/athlify --json title,body,assignees,url`.
5. Return the issue URL and briefly confirm the assignment state.

If GitHub CLI authentication or repository access fails, report the error
instead of claiming the issue was created.
