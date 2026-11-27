# CareerBit — Milestone 2 Progress and Presentation Pack

## 1. Progress summary (source audit and initial implementation)
Completed in the Milestone 2 working copy:
- Inspected the existing frontend/backend source and identified the current modules and workflow.
- Added server-side Firebase ID-token validation before issuing the CareerBit JWT.
- Hardened JWT middleware to return 401 for invalid/expired tokens.
- Restricted answer submission, interview completion and report retrieval to the authenticated interview owner.
- Added input validation and score-range validation for AI evaluations.
- Added PDF upload MIME/size checks and a 5 MB upload limit.
- Changed paid-plan order creation so plan amount and credits are chosen by the backend, not trusted from the browser.
- Added payment signature comparison using a constant-time comparison and user/order ownership check.
- Added automated unit tests for score normalization and interview metric calculations.
- Removed unsupported homepage accuracy and role-count claims pending measurement.
- Added local environment templates, setup instructions, system design and test-plan documents.

Important: these are code changes in the supplied working copy. Live application execution, production build, API integration, browser demonstration, payment sandbox and user tests remain to be run.

## 2. Team contribution statement
Fill in the actual names and verified work. Do not claim work for a member who did not perform it.

| Team member | Contribution | Evidence |
|---|---|---|
| [Member 1 / name] | [Frontend modules / screens] | [Commits, screenshots, demo] |
| [Member 2 / name] | [Backend APIs / database] | [Commits, Postman collection] |
| [Member 3 / name] | [AI integration / testing] | [Prompts, test logs] |
| [Member 4 / name] | [Documentation / UI / validation] | [Diagrams, report, feedback] |

## 3. Demonstration script (6–8 minutes)
1. Problem and objective (30–45 sec): candidates need role-specific interview practice and useful feedback.
2. Architecture (45 sec): React frontend, Express API, MongoDB, Firebase sign-in, OpenRouter evaluation and optional Razorpay credits.
3. Sign-in and setup (45 sec): sign in, choose role, experience and interview mode.
4. Resume workflow (45 sec): optionally upload a text-based PDF and show extracted skills/projects.
5. Interview (2 min): generate five questions, answer two live, show timer and AI feedback. Explain that remaining questions are completed in a full run.
6. Report (1 min): show overall score, confidence, communication, correctness and question-level feedback; download PDF.
7. History (30 sec): open a saved report.
8. Engineering evidence (1 min): show API tests, MongoDB records, unit tests and test summary.
9. Limitations and next steps (30 sec): AI variability, scanned PDF OCR, speech browser compatibility, performance measurement and more user testing.

## 4. Suggested viva questions and concise answer points
**Why React?** Component reuse and state-driven interfaces support a multi-step interview workflow.

**Why Express and Node.js?** A lightweight JavaScript backend exposes REST endpoints and shares the language ecosystem with the frontend.

**Why MongoDB?** Interview sessions contain variable numbers of embedded question/answer/evaluation objects; document storage fits this data shape.

**Why Firebase Authentication?** It provides Google sign-in; the backend validates the returned ID token before issuing its own application JWT.

**Why OpenRouter?** It provides an API route to language models for contextual question generation and structured answer evaluation.

**How are answers evaluated?** The backend sends the question and answer with a rubric; the AI returns confidence, communication, correctness and written feedback. The backend validates scores before saving.

**How do you protect interview data?** Protected endpoints verify the application JWT and query interview records using both interview ID and authenticated user ID.

**How are payments secured?** The backend selects plan prices/credits, stores the Razorpay order, verifies the HMAC signature and checks order ownership before granting credits.

**What are the limitations?** Model feedback may vary; AI scoring is not a certified hiring assessment; scanned PDF OCR is not implemented; browser speech support varies; external services require connectivity.

**What is the next development step?** Complete live integration tests, measure API/AI latency, collect user feedback, fix observed issues and improve reliability.

## 5. Remaining work before final evaluation
- Install dependencies cleanly on the development machine.
- Configure private `.env` files locally and verify secrets are not committed.
- Start MongoDB, backend and frontend; verify health endpoint.
- Run frontend lint/build and backend unit tests.
- Perform complete end-to-end interview with real test account.
- Test authorization with two separate user accounts.
- Test Razorpay only in test mode if payment is part of the demo.
- Capture genuine screenshots and short demo recording.
- Execute test plan and enter actual results.
- Collect real user feedback and record the sample size.
- Confirm team member contributions and mentor feedback.
- Rehearse the demo and prepare a backup screen recording.

## 6. Evidence checklist
- [ ] Home page and authentication screenshot
- [ ] Interview setup screenshot
- [ ] Resume analysis screenshot (if used)
- [ ] Generated questions screenshot
- [ ] Answer feedback screenshot
- [ ] Completed report screenshot
- [ ] Interview history screenshot
- [ ] Postman/API test evidence
- [ ] MongoDB user/interview/payment evidence (redact personal data)
- [ ] Unit test output
- [ ] Frontend lint and build output
- [ ] Performance measurement sheet
- [ ] User feedback summary
- [ ] Demo recording
