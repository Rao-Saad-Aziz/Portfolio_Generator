import { redirect } from "next/navigation";
import { authenticated } from "@/lib/security.mjs";
import Admin from "@/components/Admin";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  if (!(await authenticated())) redirect("/admin/login");
  return <Admin />;
}
