# ResumeRadar

AI-powered resume analyser and job application tracker. Upload a resume, paste a job description, and get an instant AI breakdown of fit score, strengths, gaps, keyword matches, and a tailored project suggestion, all backed by a full AWS serverless stack.

**Live app:** [https://drop5wfazvg0i.cloudfront.net](https://drop5wfazvg0i.cloudfront.net)

![Status](https://img.shields.io/badge/status-live-brightgreen) ![AWS](https://img.shields.io/badge/AWS-Lambda%20%7C%20Bedrock%20%7C%20DynamoDB-orange) ![React](https://img.shields.io/badge/frontend-React-61DAFB)

---

## What it does

- **Resume vs. job fit analysis** — drag-and-drop a PDF resume and paste a job description, get back a 0–100 fit score, match level, a written summary, categorized strengths and weaknesses, keyword gap analysis, and a suggested 1–3 day project to close the biggest gap.
- **Application tracker dashboard** — every analysis can be saved into a Notion-style table with company, role, status, salary, next action, and reference link. You can also add applications manually, even ones never run through the analyser.
- **Google sign-in** — accounts are per-user via Google OAuth, so your data is private and persists across devices.
- **Dark / light mode** — full theme support throughout.

---

## Tech stack

**Frontend**
- React (Create React App)
- AWS Amplify Auth (`@aws-amplify/auth`) for Google OAuth via Cognito
- Deployed as a static site via S3 + CloudFront

**Backend**
- AWS Lambda (Node.js) — `analyse`, `save`, `history`, `update`, `delete`
- API Gateway (REST, AWS_PROXY integration, CORS enabled)
- Amazon Bedrock — Claude Haiku 4.5 (`us.anthropic.claude-haiku-4-5-20251001-v1:0`) for resume analysis
- DynamoDB — `Applications` and `Users` tables
- Amazon Cognito — User Pool with Google as a federated identity provider

---

## Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│   React SPA │─────▶│ API Gateway  │─────▶│   Lambda    │
│ (CloudFront)│      │   (REST)     │      │  functions  │
└─────────────┘      └──────────────┘      └──────┬──────┘
       │                                            │
       │                                   ┌────────┼────────┐
       ▼                                   ▼        ▼        ▼
┌─────────────┐                     ┌──────────┐ ┌──────┐ ┌────────┐
│   Cognito    │                    │ DynamoDB │ │Bedrock│ │  S3   │
│ (Google IdP) │                    │          │ │(Haiku)│ │(uploads)│
└─────────────┘                     └──────────┘ └──────┘ └────────┘
```

Resumes are uploaded per-analysis as base64 in the request body — they are parsed in-memory by the Lambda and never persisted to S3, so users can tailor a different resume for every job without managing multiple stored versions.

---

## Project structure

```
resumeradar/
├── frontend/                 # React app (Create React App)
│   ├── public/
│   │   ├── favicon.ico
│   │   └── index.html
│   └── src/
│       ├── components/       # AuthWrapper, dashboard, results, etc.
│       ├── config/
│       │   └── auth.js       # Amplify / Cognito config
│       └── pages/
│           └── LoginPage.jsx
└── backend/
    └── lambdas/
        ├── analyse/          # Resume + JD → Bedrock → fit analysis
        ├── save/              # Persist an application to DynamoDB
        ├── history/           # Fetch all applications for a user
        ├── update/            # Patch fields on an existing application
        └── delete/            # Remove an application
```

---

## Getting started locally

### Prerequisites
- Node.js 18+
- AWS CLI configured with credentials that have access to the relevant Lambda/API Gateway/DynamoDB/Bedrock/Cognito resources
- A Google Cloud OAuth client (see [Auth setup](#auth-setup) below)

### Frontend

```bash
cd frontend
npm install
npm start
```

Runs the app locally at [http://localhost:3000](http://localhost:3000). Hot reloads on save.

### Backend (Lambdas)

Each Lambda lives in its own folder under `backend/lambdas/`. To deploy changes to a function:

```bash
cd backend/lambdas/<function-name>
zip -r function.zip index.js node_modules package.json
aws lambda update-function-code \
  --function-name resumeradar-<function-name> \
  --zip-file fileb://function.zip \
  --region us-west-2
```

---

## Auth setup

ResumeRadar uses Google OAuth via AWS Cognito as the identity provider:

1. A Google Cloud OAuth 2.0 Client ID (Web application type) with authorized origins/redirect URIs pointing at both `localhost:3000` and the production CloudFront URL.
2. A Cognito User Pool with Google registered as a federated `IdentityProvider`.
3. A Cognito Hosted UI domain that brokers the OAuth handshake and issues JWTs.
4. The frontend uses `@aws-amplify/auth`'s `signInWithRedirect({ provider: 'Google' })` to kick off the flow, and the resulting Cognito `sub` becomes the `userId` used throughout the app (replacing what was a hardcoded `dev-user` during early development).

---

## Deployment

### Frontend → S3 + CloudFront

```bash
cd frontend
npm run build
aws s3 sync build s3://manjari-prasad-resumeradar/frontend --delete --region us-west-2
aws cloudfront create-invalidation --distribution-id E2JLC9AC177D4U --paths "/*" --region us-west-2
```

The S3 bucket is configured for static website hosting with public read access scoped to the `frontend/` prefix, fronted by a CloudFront distribution for HTTPS and caching.

### Backend → Lambda + API Gateway

Lambda updates are deployed per-function (see above). Any new route additions require:
1. Creating the API Gateway resource/method with `AWS_PROXY` integration
2. Adding a CORS-enabled `OPTIONS` mock integration
3. Granting Lambda invoke permission to API Gateway
4. Redeploying the `prod` stage

---

## Known limitations / roadmap

- Daily analysis limit is currently set higher than production intent for testing purposes — should be tuned down before wider release.
- No automated tests yet.
- Company logos are fetched client-side via Clearbit's logo API with a favicon-API fallback; some obscure companies may not resolve a logo.
- Custom domain not yet configured — currently served on the raw CloudFront URL.

---

## Author

Built by Manjari Prasad