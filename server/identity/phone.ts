const DIGITS = /\D/g

export const normaliseNgPhone = (value: string): string => {
  const trimmed = value.trim()
  if (!trimmed) {
    throw new Error("Phone number is required")
  }
  const digits = trimmed.replace(DIGITS, "")
  let national = ""
  if (digits.startsWith("234") && digits.length === 13) {
    national = digits.slice(3)
  } else if (digits.startsWith("0") && digits.length === 11) {
    national = digits.slice(1)
  } else if (digits.length === 10) {
    national = digits
  }
  if (!/^[789]\d{9}$/.test(national)) {
    throw new Error("Enter a valid Nigerian phone number, starting with 0 or +234")
  }
  return `+234${national}`
}

export const isNgPhone = (value: string): boolean => {
  try {
    normaliseNgPhone(value)
    return true
  } catch {
    return false
  }
}
