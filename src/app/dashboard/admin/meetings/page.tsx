"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Trash2, Loader2, Search, Calendar, Clock, Users } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

type Meeting = {
  id: string;
  title: string;
  date: string;
  status: "draft" | "final";
  created_by: string;
  profiles?: { name: string };
  meeting_participants?: { count: number }[];
};

export default function AdminMeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    loadAllMeetings();
  }, []);

  const loadAllMeetings = async () => {
    const { data } = await supabase
      .from("meetings")
      .select("*, profiles!meetings_created_by_fkey(name), meeting_participants(count)")
      .order("date", { ascending: false });

    setMeetings((data || []) as Meeting[]);
    setLoading(false);
  };

  const handleDelete = async (meetingId: string, title: string) => {
    if (!confirm(`Hapus rapat "${title}"? Semua catatan dan action items akan ikut terhapus.`)) return;

    setDeleting(meetingId);
    const { error } = await supabase.from("meetings").delete().eq("id", meetingId);
    if (error) {
      toast.error("Gagal menghapus rapat");
    } else {
      toast.success(`Rapat "${title}" berhasil dihapus`);
      setMeetings(meetings.filter((m) => m.id !== meetingId));
    }
    setDeleting(null);
  };

  const filtered = meetings.filter(
    (m) =>
      m.title?.toLowerCase().includes(search.toLowerCase()) ||
      m.profiles?.name?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900">Semua Rapat</h1>
            <span className="rounded-full bg-purple-100 px-3 py-0.5 text-xs font-semibold text-purple-700 border border-purple-200">
              Admin
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {meetings.length} rapat dari seluruh pengguna
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari rapat..."
            className="w-full rounded-xl border border-gray-300 pl-10 pr-4 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl bg-white border border-gray-200 shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Judul</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Pembuat</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Tanggal</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Status</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Peserta</th>
                <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((meeting) => (
                <tr key={meeting.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Link
                      href={`/dashboard/meetings/${meeting.id}`}
                      className="flex items-center gap-2 text-sm font-semibold text-gray-900 hover:text-primary transition-colors"
                    >
                      <FileText className="h-4 w-4 text-gray-400" />
                      {meeting.title}
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {meeting.profiles?.name || "—"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3 w-3" />
                      {new Date(meeting.date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {meeting.status === "final" ? (
                      <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700 border border-green-200">
                        Final
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-yellow-50 px-2.5 py-0.5 text-xs font-semibold text-yellow-700 border border-yellow-200">
                        Draft
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {meeting.meeting_participants?.[0]?.count || 0}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <button
                      onClick={() => handleDelete(meeting.id, meeting.title)}
                      disabled={deleting === meeting.id}
                      className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 border border-red-200 disabled:opacity-50 transition-all"
                    >
                      {deleting === meeting.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "Hapus"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="p-12 text-center">
            <div className="mb-3 text-4xl">📋</div>
            <p className="text-sm text-gray-500">Tidak ada rapat ditemukan.</p>
          </div>
        )}
      </div>
    </div>
  );
}
