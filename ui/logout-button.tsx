"use client"

import { useRouter } from "next/navigation"
import { authClient } from "@/ui/auth-client"
import { Button } from "@/ui/button"

export const LogoutButton = () => {
  const router = useRouter()
  const handleLogout = async () => {
    await authClient.signOut()
    router.push("/login")
    router.refresh()
  }
  return (
    <Button type="button" variant="secondary" onClick={handleLogout}>
      Sign out
    </Button>
  )
}
