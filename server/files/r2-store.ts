import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { getR2Config } from "@/server/config/env"
import type { ObjectStore } from "@/server/files/object-store"

export const createR2Store = (): ObjectStore => {
  const config = getR2Config()
  const client = new S3Client({
    region: "auto",
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  })

  return {
    put: async (key, body, contentType) => {
      await client.send(
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
        }),
      )
    },
    delete: async (key) => {
      await client.send(
        new DeleteObjectCommand({
          Bucket: config.bucket,
          Key: key,
        }),
      )
    },
    get: async (key) => {
      try {
        const result = await client.send(
          new GetObjectCommand({ Bucket: config.bucket, Key: key }),
        )
        if (!result.Body) return null
        return new Uint8Array(await result.Body.transformToByteArray())
      } catch {
        return null
      }
    },
    head: async (key) => {
      try {
        const result = await client.send(
          new HeadObjectCommand({ Bucket: config.bucket, Key: key }),
        )
        return {
          size: result.ContentLength ?? 0,
          contentType: result.ContentType ?? "application/octet-stream",
        }
      } catch {
        return null
      }
    },
    signUpload: async (key, contentType, expiresSeconds) => {
      const command = new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        ContentType: contentType,
      })
      const url = await getSignedUrl(client, command, { expiresIn: expiresSeconds })
      return {
        url,
        method: "PUT" as const,
        headers: { "content-type": contentType },
        expiresAt: new Date(Date.now() + expiresSeconds * 1000),
      }
    },
    signDownload: async (key, expiresSeconds) => {
      const command = new GetObjectCommand({ Bucket: config.bucket, Key: key })
      const url = await getSignedUrl(client, command, { expiresIn: expiresSeconds })
      return { url, expiresAt: new Date(Date.now() + expiresSeconds * 1000) }
    },
  }
}
