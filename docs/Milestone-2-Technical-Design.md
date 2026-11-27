# CareerBit — Milestone 2 Technical Design

## 1. Project overview
CareerBit is an AI-powered personalized mock-interview platform. A candidate signs in, configures a role and experience level, optionally submits a PDF resume for text extraction, receives five generated interview questions, submits timed text or speech-transcribed answers, and reviews AI feedback and interview history.

## 2. Finalized system requirements

### Functional requirements
| ID | Requirement | Priority | Acceptance evidence |
|---|---|---|---|
| FR-01 | Candidate can sign in with Google through Firebase Authentication. | Must | Successful sign-in creates an application session. |
| FR-02 | Candidate can view current profile and credit balance. | Must | Dashboard/navbar displays authenticated user data. |
| FR-03 | Candidate can configure target role, experience and HR/Technical mode. | Must | Setup form submits valid values. |
| FR-04 | Candidate can optionally upload a PDF resume (maximum 5 MB). | Should | Resume text and extracted fields are returned. |
| FR-05 | System generates five interview questions using role, mode and available resume context. | Must | Five questions appear in the session. |
| FR-06 | Candidate can submit a text answer or speech-to-text transcript. | Must | Answer is sent against the current question. |
| FR-07 | System evaluates answers for confidence, communication and correctness on a 0–10 scale. | Must | Feedback and scores appear and are stored. |
| FR-08 | System calculates and stores an overall interview score. | Must | Completion report displays category and overall scores. |
| FR-09 | Candidate can view their own interview history and reports. | Must | History/report APIs return only the authenticated user's records. |
| FR-10 | Candidate can download a PDF report. | Should | A report PDF is generated in the browser. |
| FR-11 | Candidate can purchase additional credits through Razorpay. | Could | Test-mode order and signature verification update credits. |

### Non-functional requirements
- Security: authenticated routes require a signed application JWT; interview records are scoped to the authenticated user; payment values are calculated by the server.
- Reliability: malformed AI output and invalid uploads must return controlled errors rather than corrupt stored records.
- Usability: setup, question progress, timer, feedback and report are presented as separate workflow stages.
- Maintainability: frontend components, Express routes/controllers, Mongoose models and AI/payment services are separated.
- Performance: record API response times during validation; no performance target is claimed until measured.
- Compatibility: desktop Chromium is the primary demo target; speech recognition availability depends on browser support and microphone permission.

## 3. System architecture

```mermaid
flowchart LR
  C[Candidate / Browser] --> UI[React 19 + Vite + Tailwind]
  UI -->|Firebase Google sign-in| FB[Firebase Authentication]
  UI -->|HTTPS REST + JWT| API[Node.js + Express API]
  API --> DB[(MongoDB / Mongoose)]
  API --> AI[OpenRouter API]
  API --> PAY[Razorpay Orders & Signature API]
  API --> PDF[PDF.js resume extraction]
  UI --> VOICE[Browser Speech Recognition / Speech Synthesis]
  UI --> REPORT[jsPDF report export]
```

### Component responsibilities
- React pages: Home, Auth, Interview Setup, Interview History, Pricing and Report.
- React components: Navbar, Hero, Step1setup, Step2Interview, Step3Report and Timer.
- Redux: stores the authenticated user's profile and credits.
- Express routes: expose authentication, user, interview and payment endpoints.
- Middleware: JWT authentication and PDF upload handling.
- Controllers: validate requests and coordinate business logic.
- Mongoose models: persist users, interviews, nested questions and payments.
- OpenRouter service: generate questions and evaluate answers.
- Razorpay service: create orders; backend verifies signed payment callbacks.
- PDF.js: extracts text from uploaded resume PDFs.

## 4. Use-case diagram

```mermaid
flowchart LR
  Candidate((Candidate))
  subgraph CareerBit
    UC1([Sign in with Google])
    UC2([Configure interview])
    UC3([Upload and analyze resume])
    UC4([Generate interview questions])
    UC5([Answer timed questions])
    UC6([Receive AI evaluation])
    UC7([View interview history])
    UC8([View / download report])
    UC9([Purchase credits])
  end
  Candidate --> UC1
  Candidate --> UC2
  Candidate --> UC3
  Candidate --> UC4
  Candidate --> UC5
  Candidate --> UC6
  Candidate --> UC7
  Candidate --> UC8
  Candidate --> UC9
```

## 5. Interview activity flow

```mermaid
flowchart TD
  A([Start]) --> B[Google sign-in]
  B --> C[Choose role, experience and mode]
  C --> D{Resume uploaded?}
  D -- Yes --> E[Extract resume text and profile]
  D -- No --> F[Use setup form details]
  E --> G[Generate five AI questions]
  F --> G
  G --> H[Ask timed question]
  H --> I[Capture typed / speech-transcribed answer]
  I --> J[Evaluate answer with AI]
  J --> K[Save score and feedback]
  K --> L{More questions?}
  L -- Yes --> H
  L -- No --> M[Calculate overall report]
  M --> N[Save completed interview]
  N --> O[Show report and history]
  O --> P([End])
```

## 6. Sequence diagram — answer evaluation

```mermaid
sequenceDiagram
  actor Candidate
  participant UI as React Interview UI
  participant API as Express Interview API
  participant DB as MongoDB
  participant AI as OpenRouter
  Candidate->>UI: Submit answer
  UI->>API: POST /api/interview/submit-answer + JWT
  API->>DB: Find interview by ID and authenticated user
  DB-->>API: Owned interview and question
  API->>AI: Question + answer + scoring rubric
  AI-->>API: JSON scores and feedback
  API->>API: Validate score range and feedback
  API->>DB: Save answer, scores and feedback
  DB-->>API: Saved interview
  API-->>UI: Feedback and score
  UI-->>Candidate: Show feedback / next question
```

## 7. Data-flow diagram (Level 0)

```mermaid
flowchart LR
  C[Candidate] -->|Credentials, setup, answers| S((CareerBit System))
  S -->|Questions, feedback, reports| C
  S <--> |User, interview, payment records| D[(MongoDB)]
  S <--> |Question generation and evaluation| AI[OpenRouter]
  S <--> |Order creation and payment verification| R[Razorpay]
  S <--> |Identity token validation| F[Firebase]
```

## 8. Data-flow diagram (Level 1)

```mermaid
flowchart TB
  C[Candidate]
  P1((1.0 Authentication))
  P2((2.0 Resume and Interview Setup))
  P3((3.0 Question Generation))
  P4((4.0 Answer Evaluation))
  P5((5.0 Report and History))
  P6((6.0 Credit Payment))
  D1[(Users)]
  D2[(Interviews)]
  D3[(Payments)]
  AI[OpenRouter]
  FB[Firebase]
  RZ[Razorpay]

  C -->|Google ID token| P1
  P1 <--> FB
  P1 <--> D1
  P1 -->|Application JWT| C
  C -->|Role, mode, optional PDF| P2
  P2 -->|Extracted resume context| P3
  P3 --> AI
  AI -->|Five questions| P3
  P3 --> D2
  P3 -->|Questions| C
  C -->|Answer| P4
  P4 <--> AI
  P4 <--> D2
  P4 -->|Feedback| C
  C -->|History/report request| P5
  P5 <--> D2
  P5 -->|Report| C
  C -->|Plan selection| P6
  P6 <--> RZ
  P6 <--> D3
  P6 --> D1
```

## 9. Database design

### User collection
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | MongoDB primary identifier |
| `name` | String | Google display name |
| `email` | String | Unique, required |
| `credits` | Number | Defaults to 100 |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### Interview collection
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary identifier |
| `userId` | ObjectId | Reference to User |
| `role` | String | Required |
| `experience` | String | Required |
| `mode` | String | HR or Technical |
| `resumeText` | String | Optional extracted text |
| `questions` | Array | Embedded question/evaluation objects |
| `finalScore` | Number | Overall score |
| `status` | String | Incompleted or completed |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Each embedded question stores question text, difficulty, time limit, answer, feedback, score, confidence, communication and correctness.

### Payment collection
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary identifier |
| `userId` | ObjectId | Reference to User |
| `planId` | String | Paid plan identifier |
| `amount` | Number | INR amount set by server |
| `credits` | Number | Credits set by server |
| `razorpayOrderId` | String | Razorpay order reference |
| `razorpayPaymentId` | String | Set after verification |
| `status` | String | created, paid or failed |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### Entity relationship
```mermaid
erDiagram
  USER ||--o{ INTERVIEW : creates
  USER ||--o{ PAYMENT : purchases
  INTERVIEW ||--|{ QUESTION : contains
  USER {
    ObjectId _id PK
    string name
    string email UK
    number credits
  }
  INTERVIEW {
    ObjectId _id PK
    ObjectId userId FK
    string role
    string experience
    string mode
    number finalScore
    string status
  }
  QUESTION {
    string question
    string answer
    number score
    number confidence
    number communication
    number correctness
    string feedback
  }
  PAYMENT {
    ObjectId _id PK
    ObjectId userId FK
    string planId
    number amount
    number credits
    string razorpayOrderId
    string status
  }
```

## 10. API inventory
| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/auth/google` | Validate Firebase ID token and create application JWT | Public, token-validated |
| GET | `/api/auth/logout` | Clear application cookie | Public |
| GET | `/api/user/current-user` | Get current user | JWT |
| POST | `/api/interview/resume` | Upload and parse PDF resume | JWT |
| POST | `/api/interview/generate-questions` | Generate and save questions | JWT |
| POST | `/api/interview/submit-answer` | Evaluate and save one answer | JWT + ownership |
| POST | `/api/interview/finish` | Complete interview and calculate metrics | JWT + ownership |
| GET | `/api/interview/get-interview` | List current user's interviews | JWT |
| GET | `/api/interview/report/:id` | Retrieve owned report | JWT + ownership |
| POST | `/api/payment/order` | Create server-priced paid plan order | JWT |
| POST | `/api/payment/verify` | Verify signature and credit account | JWT |

## 11. Technology choices
- React + Vite: component-based UI and fast local development.
- Tailwind CSS: utility-first responsive styling.
- Redux Toolkit: shared authenticated-user and credit state.
- Node.js + Express: JavaScript REST API aligned with the frontend language.
- MongoDB + Mongoose: flexible document model for nested interview questions and feedback.
- Firebase Authentication: Google sign-in identity provider.
- OpenRouter: access to a language model for question generation and structured evaluation.
- PDF.js: text extraction from PDF resumes.
- Browser speech APIs: speech transcription and spoken prompts without a separate speech server.
- Razorpay: payment order and signature-verification workflow.
- jsPDF + AutoTable: client-side report PDF generation.

## 12. Known constraints and risks
- AI feedback can vary between runs and is not a validated psychometric or hiring assessment.
- Resume extraction quality depends on PDF text availability; scanned image PDFs may need OCR, which is not currently included.
- Browser speech recognition and speech synthesis support varies by browser and permission settings.
- External AI, Firebase and payment services require internet access and valid configuration.
- API response times and model accuracy must be measured during test execution; no accuracy percentage is asserted here.
