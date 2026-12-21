# Delivery rules (conditional: CI/CD, Dockerfile, scripts, deployment)

Sources: [workflow](../../.github/workflows/ci-cd.yml),
[CI/CD guide](../../docs/van-hanh/ci-cd.md), `Dockerfile`, `.dockerignore` and `scripts/`.

## Current pipeline

- Pull requests and pushes targeting `main` or `release/**` run `Verify`: backend verify,
  frontend lint/test/API build, image build and smoke test, browser scenario.
- After a successful push to `main`, `Publish image` pushes that tested image to GHCR
  tagged with the commit. There is no automated deployment.
- Whether `Verify` is a required check is a repository setting; do not assume it.

## Changing delivery files

- Keep default permissions read-only, `packages: write` only on the publish job,
  checkout without persisted credentials, and actions pinned to a full commit SHA with
  a version comment.
- Never publish from pull requests, weaken or skip verification to get green, or print
  secrets. Changing permissions, triggers, secrets or registry targets needs explicit
  authorization.
- The image runs as a non-root user and contains only the backend JAR and
  `frontend/dist`. `.dockerignore` is an allowlist: update it with any new image input.
- The frontend build in the image must use API mode; the UI and `/api` share an origin.
- Keep `smoke-image.sh` disposable: random credentials, loopback port, cleanup trap.
  Keep its SQL order and grants aligned with [database](database.md).
- Keep local runners non-destructive: do not add steps that kill unknown processes,
  overwrite credentials or reset existing databases.

## Deployment

Publishing an image or editing the guide does not authorize deploying. Before an
authorized deployment confirm target, image digest, runtime variables kept outside the
repository, required migrations and rollback compatibility. Replacing the container
ends all login sessions.
