"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Clock, Plus, Users, ChevronRight, Calendar } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Meeting = {
  id: string;
  title: string;
  date: string;
  status: "draft" | "final";
  created_by: string;
  meeting_participants?: { count: number }[];
};

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMeetings();
  }, []);

  const loadMeetings = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("meetings")
      .select("*, meeting_participants(count)")
      .eq("created_by", user.id)
      .order("date", { ascending: false });

    setMeetings(data || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          <p className="text-sm text-gray-500">Memuat daftar rapat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Daftar Rapat</h1>
          <p className="mt-1 text-sm text-gray-500">
            {meetings.length} rapat {meetings.length > 0 ? "telah dibuat" : "belum ada"}
          </p>
        </div>
        <Link
          href="/dashboard/meetings/create"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-light px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:from-primary-dark hover:to-primary transition-all active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Buat Meeting Baru
        </Link>
      </div>

      {/* Empty state */}
      {meetings.length === 0 ? (
        <div className="rounded-2xl bg-white border border-gray-100 p-16 text-center shadow-sm">
          <div className="mx-auto mb-4 text-6xl">📅</div>
          <h3 className="text-base font-semibold text-gray-900">Belum ada rapat</h3>
          <p className="mt-2 text-sm text-gray-500 max-w-xs mx-auto">
            Rapat yang kamu buat akan muncul di sini. Mulai dengan membuat rapat pertama.
          </p>
        </div>
      ) : (
        /* Meeting List */
        <div className="space-y-3">
          {meetings.map((meeting) => (
            <Link
              key={meeting.id}
              href={`/dashboard/meetings/${meeting.id}`}
              className="group block"
            >
              <div className="relative flex items-center gap-4 sm:gap-6 rounded-xl bg-white p-4 sm:p-5 shadow-sm border border-gray-100 transition-all hover:shadow-md hover:-translate-y-0.5 hover:border-gray-200">
                {/* Icon */}
                <div className={cn(
                  "flex h-12 w-12 flex-none items-center justify-center rounded-xl transition-colors",
                  meeting.status === "final" ? "bg-green-50" : "bg-blue-50"
                )}>
                  <FileText className={cn(
                    "h-6 w-6",
                    meeting.status === "final" ? "text-green-600" : "text-primary"
                  )} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-gray-900 truncate group-hover:text-primary transition-colors">
                      {meeting.title}
                    </h3>
                    {meeting.status === "final" ? (
                      <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700 border border-green-200 whitespace-nowrap">
                        Final
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-yellow-50 px-2 py-0.5 text-[10px] font-semibold text-yellow-700 border border-yellow-200 whitespace-nowrap">
                        Draft
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(meeting.date).toLocaleDateString("id-ID", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(meeting.date).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {meeting.meeting_participants?.[0]?.count || 0} peserta
                    </span>
                  </div>
                </div>

                {/* Arrow */}
                <ChevronRight className="h-5 w-5 text-gray-300 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
