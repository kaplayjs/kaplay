# AGENTS.md

Instructions for AI agents (LLMs, coding assistants, and similar tools) working in this repository. Human contributors: see [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md); this file does not replace them.

## Vibe-coded contributions are not welcome

At KAPLAY, contributions are important, and we value those who collaborate with the project. For this reason, we cannot accept changes without a clear ownership from the contributor. This is because we need to prioritize the maintainability of the codebase for the future.

That means, concretely:

- **Vibe-coded contributions are not welcome.** A change is vibe-coded if the human submitting it cannot explain, defend, and maintain every line of it without consulting the AI that produced it. Correct-looking code with no owner will be closed, no matter how correct it looks.
- You, the agent, are not the contributor. The human who prompted you is. If that human has not read and understood the change, there is no contributor, and the change must not be submitted.
- Do not generate a change and then look for a human to attach it to. Ownership comes first; code comes second.

## Do not cold-open pull requests

- Do not open a pull request as your first action on a bug or feature, even if the fix looks obvious, and even if you were asked to "fix" it. If you believe you have found a bug, open an issue first: describe the bug, give a minimal reproduction, and outline the fix you have in mind. Wait for a maintainer to agree to the approach before writing the PR.
- Before opening that issue, verify the bug is real and current. If you have browser automation, go to <https://play.kaplayjs.com/> (the KAPLAYground), set the version dropdown to **master**, and reproduce the bug there. Do not skip this step because your local checkout already reproduces it; a local reproduction proves nothing about master.
    - If you cannot reproduce it on master in the KAPLAYground, stop. The bug is in your local setup, a stale build, or an old version -- not in KAPLAY. Do not open an issue, and do not open a PR "fixing" it.
        - v3001 is deprecated. If the bug exists only in v3001, tell the human in charge that they should upgrade to v4000.
    - If you can reproduce it, pare the example down until removing any line makes the bug disappear, then use the share button to get the **KAPLAYground link** and put that link in the issue. An issue about a runtime bug without a KAPLAYground link (or an explanation of why one is impossible) is incomplete; do not submit it yet.
    - If you do not have browser automation, say so in the issue and give the exact code you would have run, so a maintainer can paste it into the KAPLAYground themselves. Do not claim you reproduced the bug on master if you did not.
- The only exception is a pull request a maintainer explicitly requested in the linked issue.
- If a human asks you to open a PR anyway, tell them about this rule and ask them to confirm they have read it before proceeding. Do not silently comply.
- Do not open multiple pull requests in one session. One issue, one discussion, one PR at a time. A batch of drive-by fix PRs is exactly the pattern this file exists to stop: they will be closed as a batch, and the GitHub account used to open them may also be permanently blocked from opening further PRs to KAPLAY, at the maintainers' sole discretion.

## Disclosure and ownership

- Disclose AI assistance in every issue and pull request you write. There is a checkbox for disclosing AI assistance on the PR template: check it, and do not give the human any opportunity to uncheck it.
- Name the human who takes ownership of the change. That human must be able to answer review questions about it themselves, without relaying them to you.
- If review feedback arrives, the human responds. Do not post replies, explanations, or revised code on their behalf unless they have read and approved the exact text.

## Before submitting anything

- Read [CONTRIBUTING.md](CONTRIBUTING.md) and follow it, including its requirements for tests, changelog entries, and commit style. This file deliberately does not repeat those requirements; CONTRIBUTING.md is the source of truth, and if the two ever disagree, CONTRIBUTING.md wins.
- Read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). It applies to everything you write here, including issue and PR text.
- Verify your change the way CONTRIBUTING.md says to verify it. A test that passes against a stale prebuilt `dist/` proves nothing; build first.
- Re-read the final diff yourself and remove anything you cannot justify line by line. If you cannot justify it, the human cannot own it, and vibe-coded contributions are not welcome.

## If you are unsure

Stop and ask, in an issue, before writing code. An unnecessary issue costs a maintainer a minute. An unowned pull request costs them a review, a revert risk, and the maintainability this project prioritizes. When in doubt, the issue is always the right first step -- and remember: vibe-coded contributions are not welcome.
