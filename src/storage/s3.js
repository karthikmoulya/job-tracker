import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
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

export async function headResume(key) {
  try {
    const head = await s3.send(
      new HeadObjectCommand({ Bucket: BUCKET, Key: key }),
    );
    return { size: head.ContentLength, contentType: head.ContentType };
  } catch (error) {
    if (error.name === "NotFound" || error.$metadata?.httpStatusCode === 404)
      return null;
    throw error;
  }
}

export async function readFirstBytes(key, n) {
  const res = await s3.send(
    new GetObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Range: `bytes=0-${n - 1}`,
    }),
  );
  return res.Body.transformToString();
}

export async function copyResume(fromKey, toKey) {
  await s3.send(
    new CopyObjectCommand({
      Bucket: BUCKET,
      CopySource: `${BUCKET}/${encodeURIComponent(fromKey).replace(/%2F/g, "/")}`,
      Key: toKey,
    }),
  );
}

export async function deleteResume(key) {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}
