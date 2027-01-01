import type { FormEvent } from "react"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"
import { checklistLabel, type ProfileCopy } from "@/ui/profile-fields"

type UploadRowProps = {
  kind: string
  accept: string
  current: { id: string; filename: string } | null
  copy: ProfileCopy
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export const UploadRow = ({ kind, accept, current, copy, onSubmit }: UploadRowProps) => (
  <form className="rounded-lg border border-gray-200 p-4" onSubmit={onSubmit}>
    <Field id={kind} label={checklistLabel(kind, copy.labels)}>
      <p className="mb-2 break-words text-sm text-gray-600">
        {current ? (
          <>
            {copy.uploaded}:{" "}
            <a
              className="font-medium text-[var(--color-primary)] underline"
              href={`/api/files/${current.id}/content`}
            >
              {current.filename}
            </a>
          </>
        ) : (
          copy.notUploaded
        )}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input id={kind} name={kind} type="file" accept={accept} required />
        <Button type="submit" variant="secondary" className="shrink-0">
          {current ? copy.replace : copy.upload}
        </Button>
      </div>
    </Field>
  </form>
)
