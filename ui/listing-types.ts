export const LISTING_TYPES = [
  { value: "employment", label: "Employment" },
  { value: "graduate-programme", label: "Graduate Programme" },
  { value: "internship", label: "Internship" },
  { value: "trainee-placement", label: "Trainee Placement" },
  { value: "service-placement", label: "Service Placement" },
  { value: "scholarship", label: "Scholarship" },
] as const

export type ListingType = (typeof LISTING_TYPES)[number]["value"]

export const listingTypeLabel = (value: string | null | undefined) =>
  LISTING_TYPES.find((item) => item.value === value)?.label ?? "Employment"

export const isListingType = (value: string): value is ListingType =>
  LISTING_TYPES.some((item) => item.value === value)
