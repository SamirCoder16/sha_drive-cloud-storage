import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectVersionsCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { BUCKET_NAME, client } from "../configs/s3.config.js";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// upload to s3
export const uploadToStorage = async (
  fileStream,
  s3_key,
  mimeType,
  fileSize,
) => {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: s3_key,
    Body: fileStream,
    ContentType: mimeType,
    ContentLength: fileSize,
  });

  await client.send(command);
  return {
    s3Key: s3_key,
  };
};

// get presigned url from s3 for (preview / download) (valid for 5 hour)
export const getSignedFileUrl = async (s3_key) => {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: s3_key,
  });

  const url = await getSignedUrl(client, command, { expiresIn: 18000 }); // expires in 5 hrs
  return url;
};

// permanently delete s3 key neon object storage
export const deleteFromStorage = async (s3_key) => {
  if (!s3_key) return;
  try {
    const { Versions = [], DeleteMarkers = [] } = await client.send(
      new ListObjectVersionsCommand({
        Bucket: BUCKET_NAME,
        Prefix: s3_key,
      }),
    );

    const objects = [...Versions, ...DeleteMarkers]
      .filter((v) => v.Key === s3_key)
      .map(({ Key, VersionId }) => ({ Key, VersionId }));

    if (objects.length > 0) {
      await client.send(
        new DeleteObjectCommand({
          Bucket: BUCKET_NAME,
          Delete: {
            Objects: objects,
          },
        }),
      );
    } else {
      await client.send(
        new DeleteObjectCommand({
          Bucket: BUCKET_NAME,
          Key: s3_key,
        }),
      );
    }
  } catch (error) {
    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: BUCKET_NAME,
          Key: s3_key,
        }),
      );
    } catch (fallbackError) {
      console.error("Error deleting from storage:", fallbackError);
      throw fallbackError;
    }
  }
};

// Batch permanently delete s3 keys neon object storage
export const deleteMultipleFromStorage = async (s3_keys) => {
  if (!s3_keys || s3_keys.length === 0) return;

  await Promise.all([s3_keys.map(deleteFromStorage)]);
};
