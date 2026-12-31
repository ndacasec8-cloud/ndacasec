export type SignedUpload = {
  url: string
  method: "PUT"
  headers: Record<string, string>
  expiresAt: Date
}

export type SignedDownload = {
  url: string
  expiresAt: Date
}

export type ObjectStore = {
  put: (key: string, body: Uint8Array, contentType: string) => Promise<void>
  delete: (key: string) => Promise<void>
  get: (key: string) => Promise<Uint8Array | null>
  head: (key: string) => Promise<{ size: number; contentType: string } | null>
  signUpload: (key: string, contentType: string, expiresSeconds: number) => Promise<SignedUpload>
  signDownload: (key: string, expiresSeconds: number) => Promise<SignedDownload>
}
