const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb");
const { randomUUID } = require("crypto");

const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-west-2" }));

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

exports.handler = async (event) => {
  try {
    const { userId, company, role, status, salary, salaryType, contact, contactEmail, referenceLink, applicationDate, analysisResult, analysisData, suggestedProject, nextAction, notes } = JSON.parse(event.body);

    const applicationId = randomUUID();

    await client.send(new PutCommand({
      TableName: "Applications",
      Item: {
        userId,
        applicationId,
        company,
        role,
        status: status || "Applied",
        salary: salary ?? null,
        salaryType: salaryType ?? null,
        contact: contact ?? null,
        contactEmail: contactEmail ?? null,
        referenceLink: referenceLink ?? null,
        applicationDate: applicationDate ?? null,
        nextAction: nextAction ?? null,
        notes: notes ?? null,
        analysisResult: analysisResult ?? null,
        analysisData: analysisData ?? analysisResult ?? null,
        suggestedProject: suggestedProject ?? null,
        savedAt: new Date().toISOString()
      }
    }));

    return {
      statusCode: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ applicationId, status: "Applied" })
    };

  } catch (error) {
    console.error("Save Lambda error:", error);
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: "Internal server error" })
    };
  }
};
