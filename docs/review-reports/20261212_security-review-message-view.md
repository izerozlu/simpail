# Security review: message view feature

| Item        | Value                                                       |
| ----------- | ----------------------------------------------------------- |
| Date        | 2026-12-12                                                  |
| Branch      | `feat/gmail-inbox`                                          |
| Last commit | `7cc1a33` docs(license): add polyform noncommercial license |
| Commit hash | `7cc1a33c40e722d7347bd920ff85ca56de241a77`                  |
| Commit date | 2026-12-11 22:38:27 +0100                                   |
| Reviewed    | The uncommitted changes on top of the last commit           |

## Result

No security gap was found. No finding reached the confidence limit (8 of 10).

## Scope and method

- Scope: only the uncommitted changes (staged and unstaged) for the message view feature.
- The older commits on the branch were not reviewed.
- Method: code reading only. The app and the tests were not run for this review.

## What was checked

| Risk                                                     | Guard in the code                                                                                                                                                          | Status |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Script in email HTML (XSS)                               | DOMPurify in `src/renderer/src/helpers/email-document.helper.ts`, and `sandbox="allow-popups"` with no `allow-scripts` in `src/renderer/src/components/EmailBodyFrame.vue` | Safe   |
| Email reaches `window.mail` or the app page              | The iframe has an opaque origin (no `allow-same-origin`)                                                                                                                   | Safe   |
| Tracking pixels, remote CSS and fonts                    | The CSP `default-src 'none'; img-src data:` is the first element in the email `<head>`                                                                                     | Safe   |
| Email moves the window or the iframe to a different page | `will-frame-navigate` in `src/main/index.ts` blocks it                                                                                                                     | Safe   |
| Link starts a local program (`file:`, custom schemes)    | `setWindowOpenHandler` in `src/main/index.ts` opens only `http:` and `https:` links, and denies all popups                                                                 | Safe   |
| Forms that steal data                                    | Form tags are forbidden, and the sandbox has no `allow-forms`                                                                                                              | Safe   |
| Bad IPC input for `mail:get-message`                     | Zod schema in `src/main/modules/mail/presentation/get-message-request.schema.ts`, and `encodeURIComponent` on the ID in `gmail-api.client.ts`                              | Safe   |
| Token or email content in logs or IPC                    | The token stays in the main process. Error text has no token and no email body                                                                                             | Safe   |
| Subject, sender and plain text body                      | Vue text interpolation escapes them                                                                                                                                        | Safe   |

## Note

The sandbox on the email iframe is the primary guard. If `allow-scripts` or
`allow-same-origin` is added to it later, do this review again.

## Limits

- Outdated dependencies, denial of service and missing hardening were out of scope.
- The review used the files as they were on 2026-12-12. Later changes are not covered.
