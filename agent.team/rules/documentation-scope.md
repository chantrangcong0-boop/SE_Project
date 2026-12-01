# Documentation and scope (mandatory)

- Follow the source-of-truth order in [root AGENTS](../../AGENTS.md). Link the task to
  an accepted US/AC/BR/decision or a concrete defect; engineering-only tasks may have
  no US.
- Check the Question Logs of [Sprint 1](../../docs/sprint-1/question-log.md) and
  [Sprint 2](../../docs/sprint-2/question-log.md). Behavior built on a pending question
  is a demo assumption: say so, and do not mark the question resolved, decide policy or
  assign named owners yourself.
- Describe actual behavior separately from planned work. Do not present mock mode,
  memory sessions, demo billing rules or a draft sprint review as production-ready,
  JWT, real API validation or approved.
- When an authorized change alters behavior or an interface, update the affected docs
  in the same task: business rules, use cases, stories/AC, API contract, data design,
  test results and traceability. Keep existing IDs and HTML anchors stable and verify
  links after editing.
- Product and sprint documents are written in Vietnamese; match the language and
  style of the file being edited.
- Report conflicting requirements/contracts/code with paths and effect; continue
  independent work while seeking only decisions that materially block the task.
- Preserve prior evidence. Do not rewrite sprint records or old evidence to make
  completion look better. New verification records identify commit/worktree scope,
  date, environment, exact commands, results and limitations, without secrets.
  An old PASS is Documented, not newly Verified.
- Handoff separates implemented, planned, PASS/FAIL/SKIPPED/NOT VERIFIED and
  unresolved decisions. Never claim E2E, review approval, CI success or Done without
  evidence.
