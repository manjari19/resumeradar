const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, DeleteCommand } = require("@aws-sdk/lib-dynamodb");

const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-west-2" }));

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'DELETE, OPTIONS',
};

exports.handler = async (event) => {
  try {
    const { userId, applicationId } = JSON.parse(event.body);

    if (!userId || !applicationId) {
      return {
        statusCode: 400,
        headers: { ...CORS, 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: "userId and applicationId are required" })
      };
    }

    await client.send(new DeleteCommand({
      TableName: "Applications",
      Key: { userId, applicationId }
    }));

    return {
      statusCode: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ deleted: true })
    };

  } catch (error) {
    console.error("Delete Lambda error:", error);
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: "Internal server error" })
    };
  }
};
