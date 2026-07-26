import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function DashboardIndex() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const userId = user.id;

  // Get stats
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const { count: totalMeetings } = await supabase
    .from("meetings")
    .select("id", { count: "exact", head: true })
    .eq("created_by", userId)
    .gte("date", startOfMonth);

  const { count: openActions } = await supabase
    .from("action_items")
    .select("id", { count: "exact", head: true })
    .eq("assignee_id", userId)
    .in("status", ["open", "in_progress"]);

  const { count: overdueTasks } = await supabase
    .from("action_items")
    .select("id", { count: "exact", head: true })
    .eq("assignee_id", userId)
    .eq("status", "overdue");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Ringkasan</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <p className="text-sm font-medium text-gray-500">Total Rapat (Bulan Ini)</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{totalMeetings || 0}</p>
        </div>
        <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <p className="text-sm font-medium text-gray-500">Action Items (Open)</p>
          <p className="mt-2 text-3xl font-bold text-primary">{openActions || 0}</p>
        </div>
        <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <p className="text-sm font-medium text-gray-500">Overdue Tasks</p>
          <p className="mt-2 text-3xl font-bold text-red-500">{overdueTasks || 0}</p>
        </div>
      </div>

      <div className="rounded-lg bg-white p-12 shadow-sm ring-1 ring-gray-200">
        <div className="text-center">
          <p className="text-lg font-semibold text-gray-900">Belum ada data rapat</p>
          <p className="mt-2 text-sm text-gray-500">
            Mulai dengan membuat notulen rapat pertama Anda.
          </p>
          <Link
            href="/dashboard/meetings/create"
            className="mt-6 inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary/90 transition-colors"
          >
            + Buat Meeting Baru
          </Link>
        </div>
      </div>
    </div>
  );
}
