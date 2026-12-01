# Instructions for Claude

## Always make changes live

Standing instruction from the owner (1 December 2026): **every change or new
feature goes live automatically. Do not ask first, and do not stop at a pushed
branch.**

Live means merged into `main`: Vercel deploys `main` on every push, and
`vercel-build` applies migrations first (see DEPLOY.md).

When a change is done:

1. Run `npm test` and `npm run typecheck`. Only a green change goes live. If
   something fails and cannot be fixed, say so and do not merge.
2. Commit on the session's branch and push it.
3. Open a pull request into `main` (title and body in the style of the earlier
   ones: what she asked for, what changed, the tests), then merge it with a
   merge commit (`gh api -X PUT repos/604annabelle-maker/workout-loop/pulls/<n>/merge -f merge_method=merge`).
4. Tell her it is live, and that a deploy takes about a minute.
