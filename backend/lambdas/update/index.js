const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, UpdateCommand } = require("@aws-sdk/lib-dynamodb");

const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-west-2" }));

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

const ALLOWED_FIELDS = ['nextAction', 'status', 'salary', 'salaryType', 'company', 'role', 'referenceLink', 'notes', 'applicationDate'];

exports.handler = async (event) => {
  try {
    const body = JSON.parse(event.body);
    const { userId, applicationId } = body;

    if (!userId || !applicationId) {
      return {
        statusCode: 400,
        headers: { ...CORS, 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: "userId and applicationId are required" }),
      };
    }

    const updates = {};
    for (const field of ALLOWED_FIELDS) {
      if (field in body) updates[field] = body[field];
    }

    if (Object.keys(updates).length === 0) {
      return {
        statusCode: 400,
        headers: { ...CORS, 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: "No fields to update" }),
      };
    }

    const ExpressionAttributeNames = {};
    const ExpressionAttributeValues = {};
    const setParts = [];

    for (const [key, value] of Object.entries(updates)) {
      ExpressionAttributeNames[`#${key}`] = key;
      ExpressionAttributeValues[`:${key}`] = value ?? null;
      setParts.push(`#${key} = :${key}`);
    }

    await client.send(new UpdateCommand({
      TableName: "Applications",
      Key: { userId, applicationId },
      UpdateExpression: `SET ${setParts.join(', ')}`,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
    }));

    return {
      statusCode: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ updated: true }),
    };
  } catch (error) {
    console.error("Update error:", error);
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: "Internal server error" }),
    };
  }
};
