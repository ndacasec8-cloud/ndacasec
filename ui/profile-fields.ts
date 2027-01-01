export type ProfileCopy = {
  completeTitle: string
  personalSection: string
  academicSection: string
  careerSection: string
  documentsSection: string
  organisationSection: string
  contactSection: string
  submitSection: string
  submitHelp: string
  submitDisabled: string
  pendingBanner: string
  graduateNote: string
  save: string
  uploaded: string
  notUploaded: string
  replace: string
  upload: string
  intro: string
  progressLabel: string
  complete: string
  incomplete: string
  currentStudent: string
  graduated: string
  selectPrompt: string
  listHint: string
  cgpaHint: string
  rejectedBanner: string
  labels: Record<string, string>
}

export const checklistLabel = (key: string, labels: Record<string, string>) =>
  labels[key] ?? key.replace(/_/g, " ")

export const studentFieldVisibility = (status: string | null) => {
  const graduated = status === "graduated"
  return {
    level: !graduated,
    graduationYear: graduated,
    graduateDocuments: graduated,
    studentId: !graduated,
  }
}
