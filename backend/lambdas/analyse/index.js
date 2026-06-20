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
    - Compute a fit score from 0–100.
    - Identify strengths backed by explicit evidence from the resume.
    - Identify gaps/weaknesses compared to job requirements.
    - Provide actionable resume improvement suggestions.
    - Suggest one small, focused project completable in 1-3 days with AI tools — a single-feature app, CLI tool, browser extension, or focused API integration. Do NOT suggest multi-week projects.
    - Do NOT hallucinate skills or experience not present in the resume.
    - Use ONLY the provided resume and job description.
    - Return ONLY valid JSON.
    - Do NOT include markdown, explanations, or extra text.
    ---

    ### Scoring Guidelines:
    - 90–100: Excellent fit
    - 75–89: Strong fit
    - 60–74: Moderate fit
    - Below 60: Weak fit
    ---

    ### JSON Schema (must follow exactly):
    {
      "fit_score": number,
      "match_level": "Excellent" | "Strong" | "Moderate" | "Weak",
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
