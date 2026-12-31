export type ServiceRole = "web" | "worker"

export const resolveServiceRole = (value: string | undefined): ServiceRole => {
  const role = value?.trim().toLowerCase()
  if (!role || role === "web") {
    return "web"
  }
  if (role === "worker") {
    return "worker"
  }
  throw new Error("SERVICE_ROLE must be web or worker")
}

export const startCommandForRole = (role: ServiceRole): "next" | "worker" =>
  role === "worker" ? "worker" : "next"
