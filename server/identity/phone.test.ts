import { describe, expect, it } from "vitest"
import { normaliseNgPhone } from "@/server/identity/phone"

describe("Nigerian phone normalisation", () => {
  it("accepts 0-prefixed and +234 numbers and stores E.164", () => {
    expect(normaliseNgPhone("08031234567")).toBe("+2348031234567")
    expect(normaliseNgPhone("+234 803 123 4567")).toBe("+2348031234567")
    expect(normaliseNgPhone("2348031234567")).toBe("+2348031234567")
  })

  it("rejects incomplete or non-Nigerian numbers", () => {
    expect(() => normaliseNgPhone("12345")).toThrow("Nigerian phone")
    expect(() => normaliseNgPhone("+1 202 555 0100")).toThrow("Nigerian phone")
  })
})
