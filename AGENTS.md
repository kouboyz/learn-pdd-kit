# AGENTS.md

## Project

Learn PDD Kit is an unofficial Japanese learning
application for GitHub Next's PDD Kit.

Read docs/vision.md for product goals, learning
experience, and design direction.

## Language

- Write code, code comments, and commit messages in English.
- Write UI text, learning content, documentation,
  PR descriptions, and progress reports in Japanese.

## Documentation

- Keep developer docs concise and project-specific.
  Assume familiarity with standard development tools.
- Link to code, configuration, or upstream docs
  instead of restating them.
- Keep learner-facing instructions self-contained.
  Introduce unfamiliar terms when learners need them.

## Development

- Implement only the explicitly requested scope.
- Treat the roadmap as context, not as a task list.
- Do not implement future phases proactively.
- Avoid speculative abstractions and unused dependencies.
- Do not deploy or change repository visibility
  unless explicitly requested.

## Architecture

- Keep the web application statically deployable.
- Run PDD Kit in the learner's local environment.
- Keep learning content separate from presentation logic.

## Learning Content Integrity

- Clearly distinguish simulations, recorded execution
  results, and live execution.
- Never fabricate verification results.
- Distinguish model checking, formal proofs, and tests.
- State assumptions and verification boundaries.
- Validate PDD Kit instructions against the official
  documentation for the target version.

## Verification

- For changes to the review flow, use PDD Kit's
  pdd-plan and tla skills. Update plans/ and research/
  from learning intent, then check Review.model and
  replay TypeScript traces with `npm run test:model`.
- Keep plans in draft until the required reviews pass.
  Never infer an implementation proof from a TLC pass.
- Run relevant checks and builds when available.
- Verify UI changes on desktop and mobile.
- Provide screenshots for visual changes.
- Report any checks that could not be performed.
