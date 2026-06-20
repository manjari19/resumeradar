const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, QueryCommand } = require("@aws-sdk/lib-dynamodb");

const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-west-2" }));

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

exports.handler = async (event) => {
  try {
    const { userId } = JSON.parse(event.body);

    const result = await client.send(new QueryCommand({
      TableName: "Applications",
      KeyConditionExpression: "userId = :uid",
      ExpressionAttributeValues: { ":uid": userId }
    }));

    const applications = (result.Items || [])
      .map(item => ({
        ...item,
        company: item.company || '',
        role: item.role || '',
        salary: item.salary || '',
        salaryType: item.salaryType || 'Yearly',
        status: item.status || 'Applied',
        nextAction: item.nextAction || null,
        referenceLink: item.referenceLink || '',
      }))
      .sort((a, b) =>
        new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
      );

    return {
      statusCode: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ applications })
    };

  } catch (error) {
    console.error("History Lambda error:", error);
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: "Internal server error" })
    };
  }
};
