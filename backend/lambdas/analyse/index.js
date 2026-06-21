const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, GetCommand, UpdateCommand } = require("@aws-sdk/lib-dynamodb");
const pdfParse = require("pdf-parse-fork");
const { BedrockRuntimeClient, InvokeModelCommand } = require("@aws-sdk/client-bedrock-runtime");

const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-west-2" }));
const bedrockClient = new BedrockRuntimeClient({ region: "us-west-2" });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

exports.handler = async (event) => {
  try {
    const { userId, jobDescription, resumeBase64 } = JSON.parse(event.body);

    if (!resumeBase64) {
      return {
        statusCode: 400,
        headers: { ...CORS, 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: "No resume provided. Please upload a PDF." }),
      };
    }

    // Check rate limit (user record may not exist yet on first use)
    const result = await dynamo.send(new GetCommand({ TableName: "Users", Key: { userId } }));
    let user = result.Item || { dailyAnalysisCount: 0, lastAnalysisDate: '' };

    const today = new Date().toISOString().split('T')[0];
    const lastDate = user.lastAnalysisDate || '';

    if (lastDate !== today) {
      await dynamo.send(new UpdateCommand({
        TableName: 'Users',
        Key: { userId },
        UpdateExpression: 'SET dailyAnalysisCount = :zero, lastAnalysisDate = :today',
        ExpressionAttributeValues: { ':zero': 0, ':today': today },
      }));
      user.dailyAnalysisCount = 0;
      user.lastAnalysisDate = today;
    }

    const currentCount = user.dailyAnalysisCount;

    if (currentCount >= 10) {
      return {
        statusCode: 429,
        headers: { ...CORS, 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: "Daily limit exceeded. Try again tomorrow." }),
      };
    }

    // Decode PDF from base64 and extract text
    const pdfBuffer = Buffer.from(resumeBase64, "base64");
    const pdfData = await pdfParse(pdfBuffer);
    const resumeText = pdfData.text;

    const prompt = `You are an expert ATS (Applicant Tracking System) and recruiting analyst.
    Your task is to evaluate how well the RESUME matches the JOB DESCRIPTION and return a structured JSON response.
    ### Instructions:
    - Analyze the resume against the job description.
    - Calculate a fit_score using the strict rubric below — do NOT default to a middle value.
    - Identify strengths backed by explicit evidence from the resume.
    - Identify gaps/weaknesses compared to job requirements.
    - Provide actionable resume improvement suggestions.
    - Suggest one small, focused project completable in 1-3 days with AI tools — a single-feature app, CLI tool, browser extension, or focused API integration. Do NOT suggest multi-week projects.
    - Do NOT hallucinate skills or experience not present in the resume.
    - Use ONLY the provided resume and job description.
    - Return ONLY valid JSON.
    - Do NOT include markdown, explanations, or extra text.
    ---

    ### Scoring Rubric (strict — follow exactly):
    Weight hard/required qualifications (degree level, years of experience, named technologies explicitly required by the job) at 60% of the score.
    Weight soft/nice-to-have overlap at 40%.

    - 85–100: Candidate meets nearly all hard requirements (years of experience, required degree/year level, required tech stack) AND has directly relevant project or domain experience.
    - 70–84: Candidate meets most hard requirements but is missing 1-2 significant required skills or has no direct domain experience.
    - 50–69: Candidate meets baseline eligibility (e.g. year of study, citizenship) but lacks multiple core required skills or relevant domain experience.
    - 30–49: Candidate is missing a hard requirement (e.g. wrong tech stack entirely, wrong domain) but has transferable general skills.
    - Below 30: Candidate does not meet basic eligibility requirements.

    Be strict and decisive. Two different job postings should rarely produce the same score unless the candidate's fit is genuinely equivalent. Do not round toward 70–75 by default. If the role requires skills or domain the candidate has zero evidence of (e.g. QA testing vs. a pure software dev resume, or cloud ops vs. no infra experience), the score must reflect that gap honestly, even if it is uncomfortably low.
    ---

    ### JSON Schema (must follow exactly):
    {
      "fit_score": number,
      "match_level": "Excellent" | "Strong" | "Moderate" | "Weak" | "Poor",
      "scoring_rationale": string,
      "summary": string,
      "strengths": [
        {
          "category": string,
          "evidence": string
        }
      ],
      "weaknesses": [
        {
          "category": string,
          "gap": string
        }
      ],
      "suggestions": [
        {
          "priority": "High" | "Medium" | "Low",
          "recommendation": string,
          "reason": string
        }
      ],
      "keyword_analysis": {
        "matched_keywords": [string],
        "missing_keywords": [string]
      },
      "suggested_project": {
        "title": string,
        "description": string,
        "technologies": [string],
        "estimated_time": "always '1-3 days'"
      }
    }

    ### match_level mapping:
    - fit_score 85–100 → "Excellent"
    - fit_score 70–84 → "Strong"
    - fit_score 50–69 → "Moderate"
    - fit_score 30–49 → "Weak"
    - fit_score below 30 → "Poor"

    ### scoring_rationale:
    1-2 sentences explaining specifically why this score was chosen — which hard requirements were met or missed, and how the 60/40 weighting drove the final number. This is separate from the summary field and must be specific enough to be auditable.
    ---
    ### IMPORTANT:
    - Output must be a single valid JSON object.
    - No markdown.
    - No trailing commas.
    - Use empty arrays if no data is found.
    ---

    RESUME:
    ${resumeText}
    JOB DESCRIPTION:
    ${jobDescription}`;

    const response = await bedrockClient.send(new InvokeModelCommand({
      modelId: "us.anthropic.claude-haiku-4-5-20251001-v1:0",
      contentType: "application/json",
      accept: "application/json",
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 3000,
        temperature: 0.2,
        messages: [{ role: "user", content: prompt }],
      }),
    }));

    const rawText = JSON.parse(Buffer.from(response.body).toString());
    const rawContent = rawText.content[0].text;
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    const analysis = JSON.parse(jsonMatch[0]);

    // Increment daily count (creates the Users record if it doesn't exist yet)
    await dynamo.send(new UpdateCommand({
      TableName: "Users",
      Key: { userId },
      UpdateExpression: "SET dailyAnalysisCount = if_not_exists(dailyAnalysisCount, :start) + :inc, lastAnalysisDate = :today",
      ExpressionAttributeValues: { ":inc": 1, ":start": 0, ":today": today },
    }));

    return {
      statusCode: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        analysis,
        remainingAnalyses: Math.max(0, 10 - currentCount - 1),
      }),
    };
  } catch (error) {
    console.error("Lambda Error:", error);
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: "Internal server error", details: error.message }),
    };
  }
};
