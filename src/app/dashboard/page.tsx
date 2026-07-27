import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar, CheckSquare, AlertTriangle, ArrowRight, FileText, TrendingUp } from "lucide-react";

export default async function DashboardIndex() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const userId = user.id;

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

  const stats = [
    {
      label: "Total Rapat (Bulan Ini)",
      value: totalMeetings || 0,
      icon: Calendar,
      color: "from-blue-500 to-blue-600",
      bg: "bg-blue-50",
      text: "text-blue-600",
    },
    {
      label: "Action Items Open",
      value: openActions || 0,
      icon: CheckSquare,
      color: "from-orange-500 to-orange-600",
      bg: "bg-orange-50",
      text: "text-orange-600",
    },
    {
      label: "Overdue Tasks",
      value: overdueTasks || 0,
      icon: AlertTriangle,
      color: "from-red-500 to-red-600",
      bg: "bg-red-50",
      text: "text-red-600",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Ringkasan</h1>
        <p className="mt-1 text-sm text-gray-500">Overview aktivitas rapat dan tugas.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm border border-gray-100 transition-all hover:shadow-md hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                  <p className={`mt-2 text-3xl font-bold ${stat.value > 0 ? "text-gray-900" : "text-gray-400"}`}>
                    {stat.value}
                  </p>
                </div>
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.bg}`}>
                  <Icon className={`h-6 w-6 ${stat.text}`} />
                </div>
              </div>
              {/* Mini gradient bar */}
              <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${stat.color} opacity-30`} />
            </div>
          );
        })}
      </div>

      {/* CTA Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary-dark p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute bottom-0 left-0 -mb-8 -ml-8 h-40 w-40 rounded-full bg-white/5 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white">Buat Notulen Baru</h3>
            <p className="mt-1 text-sm text-white/70">
              Mulai mencatat hasil rapat dan menugaskan action items.
            </p>
          </div>
          <Link
            href="/dashboard/meetings/create"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-primary shadow-lg hover:bg-white/90 transition-all active:scale-95"
          >
            <FileText className="h-4 w-4" />
            Buat Meeting Baru
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Empty state */}
      {totalMeetings === 0 && (
        <div className="rounded-2xl bg-white border border-gray-100 p-12 text-center shadow-sm">
          <div className="mx-auto mb-4 text-5xl">📋</div>
          <h3 className="text-base font-semibold text-gray-900">Belum ada data rapat</h3>
          <p className="mt-2 text-sm text-gray-500 max-w-sm mx-auto">
            Rapat yang kamu buat dan notulen akan muncul di sini. Mulai dengan membuat rapat pertama.
          </p>
        </div>
      )}
    </div>
  );
}
