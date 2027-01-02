"use client"

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react"
import { IconButton } from "@/ui/button"

type ToastTone = "success" | "warning" | "error" | "info"

type ToastItem = { id: number; tone: ToastTone; text: string }

const ToastContext = createContext<(tone: ToastTone, text: string) => void>(() => undefined)

const icons = {
  success: <CircleCheck size={16} aria-hidden="true" />,
  warning: <TriangleAlert size={16} aria-hidden="true" />,
  error: <CircleAlert size={16} aria-hidden="true" />,
  info: <Info size={16} aria-hidden="true" />,
}

const tones: Record<ToastTone, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  error: "border-red-200 bg-red-50 text-red-900",
  info: "border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-heading)]",
}

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<ToastItem[]>([])

  const push = useCallback((tone: ToastTone, text: string) => {
    const id = Date.now() + Math.random()
    setItems((current) => [...current, { id, tone, text }])
    window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id))
    }, 5000)
  }, [])

  const value = useMemo(() => push, [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(22rem,calc(100%-2rem))] flex-col gap-2" aria-live="polite">
        {items.map((item) => (
          <div
            key={item.id}
            role={item.tone === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-2 rounded-[var(--radius)] border px-3 py-2 text-sm shadow-sm ${tones[item.tone]}`}
          >
            <span className="mt-0.5">{icons[item.tone]}</span>
            <p className="flex-1">{item.text}</p>
            <IconButton
              label="Dismiss notification"
              variant="ghost"
              className="min-h-8 min-w-8"
              onClick={() => setItems((current) => current.filter((row) => row.id !== item.id))}
            >
              <X size={14} aria-hidden="true" />
            </IconButton>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
