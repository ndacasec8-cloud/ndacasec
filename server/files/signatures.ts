export type DetectedKind = "pdf" | "docx" | "jpeg" | "png" | "webp" | "unknown"

const startsWith = (bytes: Uint8Array, signature: number[]): boolean =>
  signature.every((value, index) => bytes[index] === value)

export const detectFileKind = (bytes: Uint8Array): DetectedKind => {
  if (bytes.length >= 4 && startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) {
    return "pdf"
  }
  if (
    bytes.length >= 4 &&
    startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) &&
    Buffer.from(bytes).includes(Buffer.from("word/"))
  ) {
    return "docx"
  }
  if (bytes.length >= 3 && startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return "jpeg"
  }
  if (bytes.length >= 8 && startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "png"
  }
  if (
    bytes.length >= 12 &&
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp"
  }
  return "unknown"
}

export const kindMatchesContentType = (kind: DetectedKind, contentType: string): boolean => {
  const normalised = contentType.toLowerCase()
  if (kind === "pdf") return normalised === "application/pdf"
  if (kind === "docx") {
    return (
      normalised ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
  }
  if (kind === "jpeg") return normalised === "image/jpeg"
  if (kind === "png") return normalised === "image/png"
  if (kind === "webp") return normalised === "image/webp"
  return false
}

export const isImageKind = (kind: DetectedKind): boolean =>
  kind === "jpeg" || kind === "png" || kind === "webp"

export const isDocumentKind = (kind: DetectedKind): boolean => kind === "pdf" || kind === "docx"
