export type EmployerDecision = "approved" | "rejected" | "suspended" | "deactivated"
export type OpportunityDecision = "approved" | "rejected" | "paused" | "closed"
export type VerificationDecision = "approved" | "rejected"

const EMPLOYER: Record<string, EmployerDecision[]> = {
  pending_review: ["approved", "rejected"],
  approved: ["suspended", "deactivated"],
  suspended: ["approved", "deactivated"],
  deactivated: ["approved"],
}

const OPPORTUNITY: Record<string, OpportunityDecision[]> = {
  pending_review: ["approved", "rejected"],
  approved: ["paused", "closed"],
  paused: ["approved", "closed"],
}

const VERIFICATION: Record<string, VerificationDecision[]> = {
  pending: ["approved", "rejected"],
  rejected: ["approved"],
}

export const employerDecisions = (status: string) => EMPLOYER[status] ?? []
export const opportunityDecisions = (status: string) => OPPORTUNITY[status] ?? []
export const verificationDecisions = (status: string) => VERIFICATION[status] ?? []

export const assertDecision = <T extends string>(allowed: T[], decision: T) => {
  if (!allowed.includes(decision)) {
    throw new Error("This decision cannot be made now because the status has changed. Refresh the page to see it.")
  }
}
