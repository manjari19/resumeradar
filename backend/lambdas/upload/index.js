const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, UpdateCommand } = require("@aws-sdk/lib-dynamodb");

const s3Client = new S3Client({ region: "us-west-2" });
const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-west-2" }));

const BUCKET = "manjari-prasad-resumeradar";

exports.handler = async (event) => {
  try {
    const { userId, fileContent, fileName } = JSON.parse(event.body);

    if (!userId || !fileContent) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "userId and fileContent are required" }),
      };
    }

    const buffer = Buffer.from(fileContent, "base64");

    // Validate PDF magic bytes
    if (buffer.slice(0, 4).toString() !== "%PDF") {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "File must be a PDF" }),
      };
    }

    const s3Key = `resumes/${userId}/resume.pdf`;

    await s3Client.send(new PutObjectCommand({
      Bucket: BUCKET,
      Key: s3Key,
      Body: buffer,
      ContentType: "application/pdf",
    }));

    // UpdateItem creates the record if it doesn't exist yet
    await dynamo.send(new UpdateCommand({
      TableName: "Users",
      Key: { userId },
      UpdateExpression: "SET resumeS3Key = :key, resumeFileName = :name, updatedAt = :ts",
      ExpressionAttributeValues: {
        ":key": s3Key,
        ":name": fileName || "resume.pdf",
        ":ts": new Date().toISOString(),
      },
    }));

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ success: true, fileName: fileName || "resume.pdf" }),
    };
  } catch (error) {
    console.error("Upload Lambda Error:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Internal server error", details: error.message }),
    };
  }
};
