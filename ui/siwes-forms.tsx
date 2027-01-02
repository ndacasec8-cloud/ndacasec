"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"
import { FileUpload } from "@/ui/file-upload"
import { uploadPortalFile } from "@/ui/upload-file"

export const SiwesRequestForm = () => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = event.currentTarget
    const data = new FormData(form)
    const file = (form.elements.namedItem("requestDocument") as HTMLInputElement).files?.[0]
    if (!file) {
      setError("Upload the placement request form.")
      return
    }
    try {
      const requestDocumentId = await uploadPortalFile(file, "siwes_form")
      const response = await fetch("/api/siwes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          organisationName: String(data.get("organisationName") ?? ""),
          startsOn: String(data.get("startsOn") ?? ""),
          endsOn: String(data.get("endsOn") ?? ""),
          sessionLabel: String(data.get("sessionLabel") ?? ""),
          requestDocumentId,
        }),
      })
      const body = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(body.error ?? "Request could not be submitted")
      setMessage("Placement request submitted.")
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Request failed")
    }
  }

  return (
    <form className="mb-8 grid max-w-xl gap-4" onSubmit={(event) => void submit(event)}>
      <h2 className="text-2xl font-semibold">Request a placement</h2>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="organisationName" label="Organisation">
        <Input id="organisationName" name="organisationName" required />
      </Field>
      <Field id="sessionLabel" label="Session">
        <Input id="sessionLabel" name="sessionLabel" />
      </Field>
      <Field id="startsOn" label="Starts on">
        <Input id="startsOn" name="startsOn" type="date" />
      </Field>
      <Field id="endsOn" label="Ends on">
        <Input id="endsOn" name="endsOn" type="date" />
      </Field>
      <Field id="requestDocument" label="Request form" hint="PDF or DOCX.">
        <FileUpload id="requestDocument" name="requestDocument" accept=".pdf,.docx,application/pdf" required showEmptyHint={false} />
      </Field>
      <Button type="submit">Submit request</Button>
    </form>
  )
}

export const SiwesStudentActions = ({
  placementId,
  status,
}: {
  placementId: string
  status: string
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const patch = async (payload: Record<string, string>) => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/siwes/${placementId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Update failed")
      return
    }
    setMessage("Placement updated.")
  }

  const placement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const file = (form.elements.namedItem("placementDocument") as HTMLInputElement).files?.[0]
    if (!file) {
      setError("Upload the placement document.")
      return
    }
    try {
      const placementDocumentId = await uploadPortalFile(file, "siwes_form")
      await patch({
        action: "placement",
        organisationName: String(data.get("organisationName") ?? ""),
        supervisorName: String(data.get("supervisorName") ?? ""),
        startsOn: String(data.get("startsOn") ?? ""),
        endsOn: String(data.get("endsOn") ?? ""),
        evaluatorAccountId: String(data.get("evaluatorAccountId") ?? ""),
        placementDocumentId,
      })
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Placement could not be saved")
    }
  }

  const report = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const file = (event.currentTarget.elements.namedItem("reportDocument") as HTMLInputElement).files?.[0]
    if (!file) {
      setError("Upload the final report.")
      return
    }
    try {
      const reportDocumentId = await uploadPortalFile(file, "siwes_report")
      await patch({ action: "report", reportDocumentId })
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Report could not be saved")
    }
  }

  return (
    <div className="mt-4 space-y-4">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {status === "request_approved" ? (
        <form className="grid max-w-xl gap-3" onSubmit={(event) => void placement(event)}>
          <Field id={`org-${placementId}`} label="Host organisation">
            <Input id={`org-${placementId}`} name="organisationName" required />
          </Field>
          <Field id={`supervisor-${placementId}`} label="Supervisor">
            <Input id={`supervisor-${placementId}`} name="supervisorName" required />
          </Field>
          <Field id={`start-${placementId}`} label="Starts on">
            <Input id={`start-${placementId}`} name="startsOn" type="date" required />
          </Field>
          <Field id={`end-${placementId}`} label="Ends on">
            <Input id={`end-${placementId}`} name="endsOn" type="date" required />
          </Field>
          <Field id={`evaluator-${placementId}`} label="Evaluator account id">
            <Input id={`evaluator-${placementId}`} name="evaluatorAccountId" required />
          </Field>
          <Field id={`placement-doc-${placementId}`} label="Placement document">
            <FileUpload id={`placement-doc-${placementId}`} name="placementDocument" accept=".pdf,.docx,application/pdf" required showEmptyHint={false} />
          </Field>
          <Button type="submit">Submit placement details</Button>
        </form>
      ) : null}
      {["placement_confirmed", "in_progress", "midpoint_done"].includes(status) ? (
        <form
          className="grid max-w-xl gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            void patch({
              action: "log",
              entryDate: String(data.get("entryDate") ?? ""),
              activity: String(data.get("activity") ?? ""),
            })
          }}
        >
          <Field id={`log-date-${placementId}`} label="Logbook date">
            <Input id={`log-date-${placementId}`} name="entryDate" type="date" required />
          </Field>
          <Field id={`log-activity-${placementId}`} label="Activity">
            <Textarea id={`log-activity-${placementId}`} name="activity" required />
          </Field>
          <Button type="submit">Add logbook entry</Button>
        </form>
      ) : null}
      {["in_progress", "midpoint_done"].includes(status) ? (
        <form
          className="grid max-w-xl gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            void patch({ action: "midpoint", comment: String(data.get("comment") ?? "") })
          }}
        >
          <Field id={`mid-${placementId}`} label="Mid-point comment">
            <Textarea id={`mid-${placementId}`} name="comment" required />
          </Field>
          <Button type="submit">Submit mid-point check</Button>
        </form>
      ) : null}
      {status === "midpoint_done" ? (
        <form className="grid max-w-xl gap-3" onSubmit={(event) => void report(event)}>
          <Field id={`report-${placementId}`} label="Final report">
            <FileUpload id={`report-${placementId}`} name="reportDocument" accept=".pdf,.docx,application/pdf" required showEmptyHint={false} />
          </Field>
          <Button type="submit">Submit final report</Button>
        </form>
      ) : null}
    </div>
  )
}

export const SiwesStaffActions = ({
  placementId,
  status,
}: {
  placementId: string
  status: string
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [remarks, setRemarks] = useState("")
  const [comments, setComments] = useState("")
  const [score, setScore] = useState("")
  const [midpoint, setMidpoint] = useState("")
  const [completion, setCompletion] = useState("completed")

  const patch = async (payload: Record<string, string | number>) => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/siwes/${placementId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Update failed")
      return
    }
    setMessage("Placement updated.")
  }

  return (
    <div className="mt-3 space-y-3">
      {status === "requested" || status === "placement_submitted" ? (
        <div className="space-y-3">
          <Field id={`remarks-${placementId}`} label="Remarks" hint="Required when you reject. The student sees this.">
            <Input id={`remarks-${placementId}`} value={remarks} onChange={(event) => setRemarks(event.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() =>
                void patch({
                  action: "review",
                  decision: "request_approved",
                  ...(remarks.trim() ? { remarks: remarks.trim() } : {}),
                })
              }
            >
              {status === "requested" ? "Approve request" : "Confirm placement"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                if (!remarks.trim()) {
                  setError("Enter the reason before you reject this placement.")
                  return
                }
                void patch({ action: "review", decision: "rejected", remarks: remarks.trim() })
              }}
            >
              Reject
            </Button>
          </div>
        </div>
      ) : null}
      {status === "in_progress" || status === "placement_confirmed" ? (
        <div className="space-y-3">
          <Field id={`midpoint-${placementId}`} label="Mid-point comment">
            <Input id={`midpoint-${placementId}`} value={midpoint} onChange={(event) => setMidpoint(event.target.value)} />
          </Field>
          <Button
            type="button"
            onClick={() => {
              if (!midpoint.trim()) {
                setError("Enter the mid-point comment.")
                return
              }
              void patch({ action: "midpoint", comment: midpoint.trim() })
            }}
          >
            Record mid-point review
          </Button>
        </div>
      ) : null}
      {status === "final_submitted" ? (
        <div className="space-y-3">
          <Field id={`comments-${placementId}`} label="Evaluation comments">
            <Input id={`comments-${placementId}`} value={comments} onChange={(event) => setComments(event.target.value)} />
          </Field>
          <Field id={`score-${placementId}`} label="Score">
            <Input id={`score-${placementId}`} type="number" min={0} max={100} value={score} onChange={(event) => setScore(event.target.value)} />
          </Field>
          <Button
            type="button"
            onClick={() => {
              if (!comments.trim() || score.trim() === "") {
                setError("Enter the evaluation comments and a score.")
                return
              }
              void patch({ action: "evaluate", comments: comments.trim(), score: Number(score) })
            }}
          >
            Record evaluation
          </Button>
        </div>
      ) : null}
      {status === "evaluated" ? (
        <div className="space-y-3">
          <Field id={`completion-${placementId}`} label="Completion">
            <Select id={`completion-${placementId}`} value={completion} onChange={(event) => setCompletion(event.target.value)}>
              <option value="completed">Completed</option>
              <option value="incomplete">Incomplete</option>
            </Select>
          </Field>
          <Button type="button" onClick={() => void patch({ action: "complete", status: completion })}>
            Save completion
          </Button>
        </div>
      ) : null}
      {message ? <p role="status">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </div>
  )
}

export const SiwesEvaluationForm = ({ placementId }: { placementId: string }) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const data = new FormData(event.currentTarget)
    const response = await fetch(`/api/siwes/${placementId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "evaluate",
        comments: String(data.get("comments") ?? ""),
        score: Number(data.get("score") ?? 0),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Evaluation could not be saved")
      return
    }
    setMessage("Evaluation submitted.")
  }

  return (
    <form className="mt-3 grid max-w-xl gap-3" onSubmit={(event) => void submit(event)}>
      <Field id={`comments-${placementId}`} label="Evaluation comments">
        <Textarea id={`comments-${placementId}`} name="comments" required />
      </Field>
      <Field id={`score-${placementId}`} label="Score">
        <Input id={`score-${placementId}`} name="score" type="number" min={0} max={100} />
      </Field>
      <Button type="submit">Submit evaluation</Button>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
    </form>
  )
}
