import type { Metadata } from "next";
import { AdminPanel } from "@/components/admin/AdminPanel";

export const metadata: Metadata = { title: "Contest admin | SyncUp", robots: { index: false } };

/** TODO: BACKEND  Also check the admin role on the server before rendering this page. */
export default function AdminPage() {
  return <AdminPanel />;
}
