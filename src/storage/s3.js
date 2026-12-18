import { S3Client } from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";

const s3 = new S3Client({ region: process.env.AWS_REGION });
const BUCKET = process.env.S3_BUCKET;

export async function createResumeUpload(key, maxBytes) {
  const { url, fields } = await createPresignedPost(s3, {
    Bucket: BUCKET,
    Key: key,
    Conditions: [
      ["content-length-range", 1, maxBytes],
      { "Content-Type": "application/pdf" },
    ],
    Fields: {
      "Content-Type": "application/pdf",
    },
    Expires: 300,
  });
  return { url, fields };
}
