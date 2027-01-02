import { schoolConfig } from "@/school/school.config"

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: schoolConfig.timeZone,
})

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: schoolConfig.timeZone,
})

export const formatDate = (value: Date) => dateFormat.format(value)

export const formatDateTime = (value: Date) => dateTimeFormat.format(value)
