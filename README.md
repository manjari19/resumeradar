# ResumeRadar

AI-powered job application tracker that analyses how well your resume matches a job description.

## Features

- **Resume Analysis** — paste a job description and get an AI fit score with tailored feedback
- **Application Dashboard** — track all your job applications in one place
- **Edit & Update** — update application status and re-run analysis at any time
- **Google Sign-In** — secure authentication via AWS Cognito
- **Dark / Light mode**

## Stack

| Layer | Tech |
|---|---|
| Frontend | React, AWS Amplify (Auth) |
| Auth | AWS Cognito (Google OAuth) |
| Backend | AWS Lambda (Node.js) |
| AI | Amazon Bedrock (Claude Haiku) |
| Storage | Amazon DynamoDB, S3 |

## Project Structure

```
resumeradar/
├── frontend/          # React app
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # AnalysePage, DashboardPage
│   │   ├── config/        # Amplify auth config
│   │   └── api.js         # API calls to Lambda
│   └── public/
└── backend/
    └── lambdas/
        ├── analyse/   # AI resume analysis via Bedrock
        ├── upload/    # Resume upload to S3
        ├── save/      # Save application to DynamoDB
        ├── history/   # Fetch application history
        ├── update/    # Update application record
        └── delete/    # Delete application
```

## Getting Started

### Frontend

```bash
cd frontend
npm install
npm start
```

Requires a `.env` file with your Amplify/Cognito config — see `src/config/auth.js` for the expected variables.

### Backend

Each Lambda in `backend/lambdas/` is deployed independently to AWS. Install dependencies per function:

```bash
cd backend/lambdas/<function-name>
npm install
```
