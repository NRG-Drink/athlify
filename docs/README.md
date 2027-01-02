# Athlify Documentation

This is the documentation hub for Athlify. It lists the documentation of the
software, the school documents and the context for AI-assisted work.

## Software

| Document | Purpose |
| --- | --- |
| [`concept/CONCEPT.md`](concept/CONCEPT.md) | Functional scope, use cases, roadmap and quality requirements |
| [`concept/user_stories.md`](concept/user_stories.md) | User stories, priorities and acceptance criteria |
| [`GLOSSARY.md`](GLOSSARY.md) | Shared domain and user-facing terminology |
| [`concept/architecture.md`](concept/architecture.md) | Architecture |
| [`concept/technology-stack.md`](concept/technology-stack.md) | Technology stack |
| [`concept/data-model.md`](concept/data-model.md) | Data model, activity fields and merge rules |
| [`concept/activity-management.md`](concept/activity-management.md) | Activity table, calendar and merging |
| [`concept/api-design.md`](concept/api-design.md) | API design |
| [`concept/security.md`](concept/security.md) | Security |
| [`concept/testing-deployment.md`](concept/testing-deployment.md) | Testing and deployment |
| [`copilot/backend/TESTING.md`](copilot/backend/TESTING.md) | Backend tests: categories (`#Unit`, `#Internal`, `#External`, areas) and how to run them |
| [`copilot/adr/README.md`](copilot/adr/README.md) | Cross-cutting architecture decisions |
| [`copilot/frontend/adr/README.md`](copilot/frontend/adr/README.md) | Frontend architecture decisions |
| [`copilot/backend/adr/README.md`](copilot/backend/adr/README.md) | Backend architecture decisions |
| [`CONFIGURATION.md`](CONFIGURATION.md) | Backend, frontend and tooling configuration |
| [`SEEDING.md`](SEEDING.md) | Sample data: the seed tool, areas, safety and Compose |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Branches, commits, git hooks and documentation rules |
| [`help-wiki/PLAYBOOK.md`](help-wiki/PLAYBOOK.md) | Structure, placement rules and page inventory of the user help |
| [`help-wiki/STYLE-GUIDE.md`](help-wiki/STYLE-GUIDE.md) | Voice, page types, reading flow and screenshots of the user help |
| [`PWA.md`](PWA.md) | The installable app: scope, how it works, hosting and tests |
| [`PWA-EVALUATION.md`](PWA-EVALUATION.md) | PWA suitability, recommended features and required work |
| [`EXTRA-EFFORT.md`](EXTRA-EFFORT.md) | Work beyond the course requirements (draft) |

## School

| Document | Purpose |
| --- | --- |
| [`administration/Projekt_2.pdf`](administration/Projekt_2.pdf) | Course assignment and grading schema |
| [`administration/mail_submit-project.md`](administration/mail_submit-project.md) | Project proposal and its approval |
| [`administration/AthlifyV2.html`](administration/AthlifyV2.html) | Early UI mockup |

## AI documentation

[`copilot/README.md`](copilot/README.md) is the index of the context for
AI-assisted work, including the implementation status. Its entry points are the
[product requirements](copilot/PRD.md), the
[architecture document](copilot/SAD.md) and the
[personas](copilot/personas.md).

## Document boundaries

- Each fact has one home; other documents link to it.
- Help for users of the app belongs in the [help site](../help/README.md).
- Product and domain requirements belong in `concept/`.
- Shared terminology belongs in `GLOSSARY.md`.
- All AI and frontend/backend implementation context belongs in `copilot/`.
- Difficult-to-reverse cross-cutting decisions belong in `copilot/adr/`.
