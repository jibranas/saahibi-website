# PRD: Capture-to-Distribution Tool (v1)

**Owner:** Jibran
**Status:** Draft
**Last updated:** 2026-12-10

---

## 1. Overview

A personal tool that turns raw thoughts captured on a phone (voice, photos, text) into a published blog post and a subscriber newsletter. An agent drafts the content, the owner refines it by chat, and nothing is published or sent without explicit approval.

The pipeline is built so that one captured bundle can later produce more outputs (social posts, posters, video) without changing the capture or drafting stages.

## 2. Problem

Ideas arrive in the moment (reading something, seeing a poster, a passing reflection). Turning them into a post and newsletter today requires sitting down at a desk, assembling context by hand, and drafting from scratch. That friction means most ideas never get published.

## 3. Goals

- Capture a thought in under a minute from a phone, in any mix of voice, photo, and text.
- Get a usable first draft of a blog post and newsletter without manual assembly.
- Refine the draft conversationally ("make it shorter") from the same phone.
- Publish the post and send the newsletter with a mandatory test step, so a bad send never reaches subscribers.

## 4. Non-goals (v1)

- Social media posts, posters, video
- Scheduled sends
- Learning the owner's voice from past posts
- Multi-user support (single owner only)
- Replacing the existing blog admin page

## 5. User

One user: the site owner. Captures mostly on a phone (iPhone or Android), occasionally at a desk.

## 6. Existing system (context)

- Node.js website with MDX blog posts and an admin page
- Hosted on Vercel; a commit to the production branch triggers an automatic deploy
- Resend for email and the subscriber list

## 7. Chosen approach

**Capture channel: Telegram bot.** Chosen over a web capture page and email-in because it handles voice, photos, and text natively on both iPhone and Android, needs no capture UI to build, and supports chat-based refinement out of the box. The Bot API is free. The owner will need to install Telegram.

## 8. User flow

1. **Capture.** Owner sends voice notes, photos, and text to their own bot, optionally with an intent note (e.g. "newsletter, reflective tone"), then sends `/done`.
2. **Normalize.** Server transcribes audio and describes images. The bundle becomes text context.
3. **Draft.** Agent writes the blog post (MDX) and the newsletter version. The draft is saved outside git. The bot replies with a link to the draft in the existing admin page.
4. **Refine.** Owner replies in chat with edits. The bot updates the same draft; the link does not change.
5. **Approve.** Owner taps Approve. The server commits the MDX to the production branch; Vercel deploys automatically.
6. **Wait for live.** The server polls the post URL until it returns 200 (with a timeout). On failure or timeout, the bot reports it and nothing is sent.
7. **Test.** The server renders the newsletter HTML and emails it to the owner with a "[TEST]" subject prefix. The bot replies with a **Send to subscribers** button.
8. **Send.** Owner reviews the test email and taps Send. The server creates and sends the Resend broadcast to the subscriber segment. The bot confirms with the broadcast ID.

## 9. Functional requirements

### 9.1 Capture
- Accept voice notes, photos, text, and an optional intent note in a single bundle.
- `/done` closes the bundle and triggers drafting.
- Respond only to the owner's Telegram user ID; ignore all other senders.
- Handle files up to the Telegram Bot API download limit of 20 MB; if a file exceeds it, tell the owner and suggest an alternative.

### 9.2 Normalization
- Transcribe audio (must accept iPhone and Android formats; Telegram voice notes arrive as OGG/Opus).
- Describe images with a vision model.
- Preserve the original media references with the bundle.

### 9.3 Drafting
- Produce two outputs from one bundle: a blog post (MDX, matching the site's existing frontmatter and conventions) and a newsletter version.
- Respect the intent note when present.
- Save the draft with a status and a content hash.
- Reply with a link to the draft in the admin page (behind the existing login or a signed token).

### 9.4 Refinement
- Free-text chat replies are treated as edit instructions against the current draft.
- Each revision updates the same draft and changes its content hash.

### 9.5 Publishing
- Approve commits the MDX to the production branch using a repo-scoped token.
- Poll the live post URL until it returns 200, with a timeout and a clear failure message.

### 9.6 Newsletter
- Render email-safe HTML from the same content.
- Include Resend's unsubscribe placeholder in every newsletter.
- Send a test email to the owner before any subscriber send is possible.
- Send via Resend Broadcasts to the subscriber segment.

## 10. Safeguards

- **Test required:** the Send button is enabled only when the site is `live` and a test email exists for the current content. Any edit after the test invalidates it (see section 11.4).
- **Idempotency:** email status moves one way (`untested` → `test_sent` → `sending` → `sent`), and the broadcast ID is stored before the send call. A repeated tap on Send, or a retry after `send_failed`, cannot send twice.
- **No auto-send:** nothing publishes or sends without an explicit tap.
- **Least privilege:** the GitHub token is scoped to the one repo with contents-write only, stored as a server secret. The bot token and Resend key are also server secrets.
- **Owner-only access:** the bot ignores everyone except the owner's user ID.

## 11. States

Each capture has three separate status fields, because publishing to the site and sending the email are different actions with different failure modes.

### 11.1 Draft status (capture and writing)

| State | Meaning | Next |
|---|---|---|
| `collecting` | Bundle open, receiving captures | `/done` → `drafted` |
| `drafted` | Agent draft exists; owner is refining | Approve → starts site track |

### 11.2 Site status (blog post)

| State | Meaning | Next |
|---|---|---|
| `unpublished` | Nothing committed yet | Approve → `publishing` |
| `publishing` | MDX committed; waiting for Vercel deploy and live URL check | URL returns 200 → `live`; deploy fails or times out → `publish_failed` |
| `live` | Post confirmed reachable at its URL; stores the published content hash | Unlocks the email track |
| `publish_failed` | Deploy failed or timed out | Owner retries or fixes → `publishing` |

### 11.3 Email status (newsletter)

Starts only when site status is `live`.

| State | Meaning | Next |
|---|---|---|
| `untested` | No test email for the current content | Test → `test_sent` |
| `test_sent` | Test email sent to the owner; stores the tested content hash | Send → `sending`; content changed → `untested` |
| `sending` | Broadcast created and send requested; broadcast ID stored before the call | Resend accepts → `sent`; error → `send_failed` |
| `sent` | Broadcast sent; broadcast ID kept for reference | Terminal |
| `send_failed` | Resend returned an error | Owner retries; check the stored broadcast ID first so a retry cannot double-send |

### 11.4 Rules between the tracks

- The email track cannot start until site status is `live`, so the email never links to a page that 404s.
- The Send button is enabled only when the current content hash equals both the published hash and the tested hash.
- If the draft changes after the site is live, the site needs a republish (new commit and a new `publishing` → `live` pass) and the email goes back to `untested`.
- Once email status is `sending` or `sent`, the newsletter content is frozen. Later edits to the blog post do not affect what was sent.

## 12. Non-functional requirements

- **Latency:** drafting feedback within a minute or two of `/done` for typical captures (target, to be measured).
- **Reliability:** every failure (transcription, deploy, send) produces a clear bot message; no silent failures.
- **Cost:** the Telegram Bot API is free; ongoing costs are transcription, the LLM, hosting, and Resend.

## 13. Success metrics

- Time from capture to published post and sent newsletter.
- Share of captures that reach a published post.
- Zero subscriber sends without a prior test of the same content.
- Number of refine rounds per post (should trend down as prompts improve).

## 14. Open questions

1. **Draft storage on Vercel.** Vercel's serverless filesystem is not persistent, so a local JSON file or SQLite will not work there. Options: a hosted store (e.g. Vercel Postgres/KV or similar), or a separate always-on server for the bot. Decide before building.
2. **Processing time limits.** Transcription plus drafting may exceed serverless function time limits. Decide whether the webhook acknowledges immediately and processes in the background, or runs on an always-on server.
3. **Transcription and LLM providers.** Not yet chosen.
4. **Resend segment.** Confirm which segment holds the subscriber list; Resend's current API sends broadcasts to a segment.
5. **Production branch.** Confirm the bot commits to the branch Vercel treats as production (usually `main`).
6. **Draft link access.** Admin login on mobile vs. a signed preview URL.

## 15. Build order

1. Telegram bot and webhook: owner-only auth, capture, `/done`.
2. Normalization: transcription and image description.
3. Drafting: agent produces MDX and newsletter; saved draft; admin link.
4. Chat refinement against the same draft.
5. Approve → commit → wait for live.
6. Newsletter render → test email → gated Send via Resend.

## 16. Future phases

- Additional outputs from the same bundle: social posts, posters, video.
- Scheduled sends (Resend supports scheduling on broadcasts).
- Voice and style learning from past posts.
- PWA manifest or Android share target if a web capture page is ever added.
