import { Download } from "lucide-react"
import { sentenceCase } from "@/ui/labels"

const OTHER_LABELS: Record<string, string> = {
  supporting: "Supporting document",
  admission_letter: "Admission letter",
  evidence: "Verification evidence",
}

export const documentLabel = (kind: string, labels: Record<string, string>) =>
  labels[kind] ?? OTHER_LABELS[kind] ?? sentenceCase(kind)

export const DocumentLinks = ({
  files,
  labels,
}: {
  files: { documentId: string; kind: string; filename: string }[]
  labels: Record<string, string>
}) => (
  <ul className="divide-y divide-[var(--color-border)]">
    {files.map((file) => (
      <li key={file.documentId}>
        <a
          href={`/api/files/${file.documentId}/content`}
          download={file.filename}
          className="flex min-h-11 items-center gap-3 py-2 text-sm hover:underline"
        >
          <Download size={18} className="flex-shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block font-semibold text-[var(--color-primary)]">Download {documentLabel(file.kind, labels)}</span>
            <span className="block break-words text-[var(--color-muted-foreground)] [overflow-wrap:anywhere]">{file.filename}</span>
          </span>
        </a>
      </li>
    ))}
  </ul>
)
