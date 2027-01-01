import Link from "next/link"
import { RoleShell } from "@/ui/role-shell"

export default function SystemHomePage() {
  return (
    <RoleShell title="System administration">
      <ul className="list-disc pl-5">
        <li>
          <Link href="/system/settings" className="underline">
            Portal settings
          </Link>
        </li>
        <li>
          <Link href="/system/roles" className="underline">
            Roles and permissions
          </Link>
        </li>
        <li>
          <Link href="/system/customiser" className="underline">
            School customiser
          </Link>
        </li>
        <li>
          <Link href="/admin/audit" className="underline">
            Audit trail
          </Link>
        </li>
      </ul>
    </RoleShell>
  )
}
