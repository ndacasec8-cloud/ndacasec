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

export const formatDate = (value: Date | string) => dateFormat.format(new Date(value))

export const formatDateTime = (value: Date | string) => dateTimeFormat.format(new Date(value))

export const formatDay = (value: Date | string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: schoolConfig.timeZone,
  }).format(new Date(value))

export const formatTime = (value: Date | string) =>
  new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: schoolConfig.timeZone,
  }).format(new Date(value))
