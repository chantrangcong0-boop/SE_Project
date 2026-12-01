# Git workflow (mandatory)

- Start with branch, HEAD, status and relevant diff. Identify preexisting changes;
  preserve their content and untracked files. Never reset/clean/stash/delete others'
  work or stage unrelated files to make a task convenient.
- Updating from the remote (when requested): fetch first, compare incoming paths with
  local changes, and prefer fast-forward only. If they collide or history diverged,
  report it before merging or rebasing.
- Work on a task branch, not directly on `main`. Use a descriptive name; history has
  `feature/*`, `chore/*` and `codex/*`. Reuse the intended branch if already on it. An
  explicit user instruction about the current branch takes precedence.
- Keep changes small and reviewable. Creating a branch does not authorize committing.
- Only when explicitly asked to commit: inspect exact staged paths/diff and use a
  meaningful message. History is mixed (`feat:`/`docs:` prefixes and plain
  sentences); no single convention is enforced.
- Never commit ignored output (`node_modules/`, `dist/`, `target/`, `.env*`, `tmp/`).
  Keep LF line endings for files pinned in `.gitattributes`.
- A pull request into `main` runs CI; a push or merge to `main` also publishes an
  image ([delivery](delivery.md)). Follow [prepare-pr](../workflows/prepare-pr.md).
- No automatic commit/push/PR creation/merge/deploy. Each needs an explicit request
  covering the action; never force-push or change GitHub settings by inference.
- Do not claim approval, required checks or branch protection that was not observed.
- Finish with actual branch/HEAD, task-owned changes, preexisting changes and
  untracked files. Report skipped checks.
