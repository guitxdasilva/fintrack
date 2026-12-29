@AGENTS.md

## Claude Code

- Specialized agents live in `.claude/agents/`:
  - `code-reviewer`: reviews a diff against the rules above.
  - `migration-guard`: writes and checks Prisma migrations and the deploy order.
  - `domain-tester`: writes unit tests for `modules/*/domain`.
- Use them for their areas instead of doing that work inline.
- Talk to the owner in Portuguese.
