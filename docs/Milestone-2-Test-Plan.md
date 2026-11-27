# CareerBit — Milestone 2 Test Plan and Results Template

## Test environment to record
- Date/time:
- OS/browser:
- Node.js/npm versions:
- MongoDB deployment/version:
- Backend commit/version:
- Frontend build/version:
- AI model/provider configured:
- Razorpay mode: Test mode only

## Functional test cases
| ID | Scenario | Steps / input | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| TC-01 | Google sign-in | Sign in using an enabled Google account | Firebase token is validated; user session is created | Pending live test | Not run |
| TC-02 | Invalid auth token | Call protected endpoint without/with invalid token | HTTP 401; no protected data returned | Pending live test | Not run |
| TC-03 | User profile | Call current-user with valid token | Only authenticated user's profile returned | Pending live test | Not run |
| TC-04 | Invalid interview setup | Submit missing role, experience or mode | HTTP 400 with validation message | Pending live test | Not run |
| TC-05 | Resume upload | Upload valid PDF under 5 MB | Extracted text/profile returned | Pending live test | Not run |
| TC-06 | Invalid resume | Upload non-PDF or PDF over 5 MB | Request rejected | Pending live test | Not run |
| TC-07 | Question generation | Submit valid role/experience/mode | Five questions saved and returned | Pending live test | Not run |
| TC-08 | Insufficient credits | Set user credits below required threshold and generate | Request rejected; credits not deducted | Pending live test | Not run |
| TC-09 | Answer evaluation | Submit answer for owned interview/question | Scores within 0–10 and feedback saved | Pending live test | Not run |
| TC-10 | Cross-user access | User A tries to submit/finish/read User B's interview | Record not disclosed or modified | Pending live test | Not run |
| TC-11 | Finish interview | Complete all five questions | Overall/category scores returned and status completed | Pending live test | Not run |
| TC-12 | Interview history | Request history | Only current user's records, newest first | Pending live test | Not run |
| TC-13 | PDF report | Download completed report | PDF file opens and contains scores/questions | Pending browser test | Not run |
| TC-14 | Payment order tampering | Submit arbitrary amount/credits with plan ID | Backend uses configured plan values; ignores client values | Pending Razorpay test | Not run |
| TC-15 | Invalid payment signature | Verify with invalid signature | HTTP 400; credits unchanged | Pending Razorpay test | Not run |
| TC-16 | Valid payment | Complete Razorpay test payment | Signature verified and configured credits added | Pending Razorpay test | Not run |

## Automated unit tests
Backend scoring utility tests are provided in `backend/utils/interviewScoring.test.js`.
Run from `backend`:

```bash
npm test
```

Expected unit test cases:
- Clamp numeric scores to the 0–10 range.
- Reject non-numeric scores.
- Calculate arithmetic means and handle empty arrays.
- Calculate overall and category interview metrics.

## Static checks
Run:

```bash
# backend
npm test

# frontend
npm run lint
npm run build
```

Record the actual command output and date. Do not label a check passed unless it completed successfully.

## Performance measurement
Measure at least 10 repeated requests for each relevant operation in the same test environment. Record median and p95 response times.

| Operation | Runs | Median (ms) | p95 (ms) | Notes |
|---|---:|---:|---:|---|
| API health | 10 | Not measured | Not measured | |
| Question generation | 10 | Not measured | Not measured | Includes external AI latency |
| Answer evaluation | 10 | Not measured | Not measured | Includes external AI latency |
| Report retrieval | 10 | Not measured | Not measured | |

## AI evaluation quality check
Use a small human-reviewed sample (for example, 10 answers across HR and Technical questions). Have a teammate independently review relevance, correctness, feedback usefulness and score consistency. Report sample size and disagreements; do not call this a statistically validated accuracy score.

| Sample | Mode | Human review notes | AI feedback useful? | Score appears reasonable? |
|---|---|---|---|---|
| 1–10 | HR / Technical | To be filled after evaluation | Pending | Pending |

## User feedback
Collect feedback from at least 3–5 target users if feasible. Ask them to rate ease of setup, question relevance, feedback usefulness and overall experience on a 1–5 scale, and collect one improvement suggestion. Include sample size and date.

## Results summary
Fill this only after test execution:
- Tests passed:
- Tests failed:
- Tests blocked:
- Key defects:
- Median/p95 latency:
- User feedback sample and average:
- Changes made after testing:
