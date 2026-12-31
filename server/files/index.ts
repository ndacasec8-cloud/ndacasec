import { getObjectStoreMode } from "@/server/config/env"
import { createMemoryStore } from "@/server/files/memory-store"
import type { ObjectStore } from "@/server/files/object-store"
import { createR2Store } from "@/server/files/r2-store"

let cached: ObjectStore | undefined

export const getObjectStore = (): ObjectStore => {
  if (cached) {
    return cached
  }
  cached = getObjectStoreMode() === "memory" ? createMemoryStore() : createR2Store()
  return cached
}
