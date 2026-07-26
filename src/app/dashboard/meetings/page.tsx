"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Clock, ExternalLink } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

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
    return <div className="text-center py-12 text-gray-500">Memuat...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Daftar Rapat</h1>
        <Link
          href="/dashboard/meetings/create"
          className="inline-flex items-center rounded-md bg-primary px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary/90"
        >
          + Buat Meeting Baru
        </Link>
      </div>

      {meetings.length === 0 ? (
        <div className="rounded-lg bg-white p-12 shadow-sm ring-1 ring-gray-200 text-center">
          <p className="text-gray-500">Belum ada rapat. Buat rapat pertama Anda.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200">
          <ul role="list" className="divide-y divide-gray-200">
            {meetings.map((meeting) => (
              <li key={meeting.id} className="relative flex justify-between gap-x-6 px-4 py-5 hover:bg-gray-50 sm:px-6">
                <div className="flex min-w-0 gap-x-4">
                  <div className="hidden h-12 w-12 flex-none items-center justify-center rounded-full bg-blue-50 sm:flex">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                  <div className="min-w-0 flex-auto">
                    <p className="text-sm font-semibold leading-6 text-gray-900">
                      <Link href={`/dashboard/meetings/${meeting.id}`}>
                        <span className="absolute inset-x-0 -top-px bottom-0" />
                        {meeting.title}
                      </Link>
                    </p>
                    <p className="mt-1 flex items-center gap-x-2 text-xs leading-5 text-gray-500">
                      <Clock className="h-3 w-3" />
                      {new Date(meeting.date).toLocaleDateString("id-ID", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-x-4">
                  <div className="hidden sm:flex sm:flex-col sm:items-end">
                    <p className="text-sm leading-6 text-gray-900">
                      {meeting.meeting_participants?.[0]?.count || 0} Peserta
                    </p>
                    {meeting.status === "draft" ? (
                      <div className="mt-1 flex items-center gap-x-1.5">
                        <div className="flex-none rounded-full bg-yellow-100/20 p-1">
                          <div className="h-1.5 w-1.5 rounded-full bg-yellow-500" />
                        </div>
                        <p className="text-xs leading-5 text-gray-500">Draft</p>
                      </div>
                    ) : (
                      <div className="mt-1 flex items-center gap-x-1.5">
                        <div className="flex-none rounded-full bg-green-100/20 p-1">
                          <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                        </div>
                        <p className="text-xs leading-5 text-gray-500">Final</p>
                      </div>
                    )}
                  </div>
                  <ExternalLink className="h-5 w-5 flex-none text-gray-400" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
