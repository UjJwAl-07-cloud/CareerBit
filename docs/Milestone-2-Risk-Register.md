# CareerBit — Updated Risk Register

| ID | Risk | Likelihood | Impact | Mitigation | Status |
|---|---|---|---|---|---|
| R-01 | AI may generate inaccurate or inconsistent questions/feedback. | Medium | High | Validate response schema and score range; review sample outputs with human evaluators; disclose AI limitations. | Mitigations partly implemented; human review pending |
| R-02 | OpenRouter outage, quota or latency interrupts interview flow. | Medium | High | Handle provider errors, show retry message, record response times; consider retry/backoff and fallback later. | Error response added; live validation pending |
| R-03 | Unauthorized user may access another user's interview report or answers. | Medium | High | Require JWT and scope every interview lookup by user ID; test with two accounts. | Ownership filters added; two-user test pending |
| R-04 | Invalid or oversized resume upload consumes resources. | Medium | Medium | Restrict PDF MIME type and upload size to 5 MB; handle malformed PDF errors. | Implemented in upload middleware; live tests pending |
| R-05 | Browser speech recognition is unavailable or microphone permission is denied. | Medium | Medium | Keep text answer input available; demonstrate on a supported browser and request permission clearly. | Text fallback exists; cross-browser test pending |
| R-06 | Firebase or MongoDB configuration prevents login/data persistence. | Medium | High | Provide environment templates, health endpoint and setup checklist; validate configuration before demo. | Templates added; local configuration pending |
| R-07 | Payment callback is forged or replayed. | Low–Medium | High | Backend-owned plan pricing, order/user ownership checks, HMAC signature verification and idempotency guard. | Core checks added; Razorpay sandbox test pending |
| R-08 | Scanned PDF contains no extractable text. | Medium | Medium | Explain text-based PDF requirement; add OCR only if project scope/time permits. | Known limitation |
| R-09 | Local machine dependency mismatch prevents the demo. | Medium | High | Fresh `npm ci`, lint/build checks, runbook, backup demo recording. | Runbook added; clean install pending |
| R-10 | Team contribution claims are inaccurate or evidence is missing. | Medium | Medium | Fill the contribution table with actual work and attach commit/screenshots/test evidence. | Team input required |

## Go/no-go checklist
- [ ] Frontend and backend install cleanly on the demo laptop.
- [ ] MongoDB health shows connected.
- [ ] Google sign-in works with the configured Firebase project.
- [ ] One complete five-question interview succeeds.
- [ ] Interview history and report load for the signed-in user.
- [ ] Another test account cannot access the first user's interview.
- [ ] Razorpay test-mode flow works if shown.
- [ ] Demo account and backup recording are ready.
