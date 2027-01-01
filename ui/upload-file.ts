export const uploadPortalFile = async (file: File, purpose: string): Promise<string> => {
  const grantResponse = await fetch("/api/files/sign-upload", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type || "application/pdf",
      byteSize: file.size,
      purpose,
    }),
  })
  const grant = (await grantResponse.json()) as {
    error?: string
    documentId?: string
    upload?: { url: string; headers: Record<string, string> }
  }
  if (!grantResponse.ok || !grant.documentId || !grant.upload) {
    throw new Error(grant.error ?? "Upload could not start")
  }
  const stored = await fetch(grant.upload.url, {
    method: "PUT",
    headers: grant.upload.headers,
    body: file,
  })
  if (!stored.ok) {
    throw new Error("The file could not be stored")
  }
  const complete = await fetch("/api/files/complete", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ documentId: grant.documentId }),
  })
  if (!complete.ok) {
    throw new Error("The file failed validation")
  }
  return grant.documentId
}
