"use client";

import { useEffect, useState } from "react";
import { Clock, Save, X } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

type ActionItem = {
  id: string;
  task: string;
  meeting_id: string;
  meetings: Record<string, any> | Record<string, any>[];
  profile?: Record<string, any> | Record<string, any>[];
  assignee_id: string;
  due_date: string;
  status: string;
};

const statusStyles: Record<string, string> = {
  open: "bg-gray-100 text-gray-700",
  in_progress: "bg-blue-100 text-blue-700",
  done: "bg-green-100 text-green-700",
  overdue: "bg-red-100 text-red-700",
  canceled: "bg-gray-100 text-gray-500 line-through",
};

const statusLabels: Record<string, string> = {
  open: "Open",
  in_progress: "In Progress",
  done: "Selesai",
  overdue: "Overdue",
  canceled: "Dibatalkan",
};

export default function ActionItemsPage() {
  const [items, setItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tempStatus, setTempStatus] = useState("");

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("action_items")
      .select("id, task, meeting_id, assignee_id, due_date, status, meetings(title), profiles:assignee_id(name)")
      .or(`assignee_id.eq.${user.id}`)
      .order("due_date", { ascending: true });

    setItems(data || []);
    setLoading(false);
  };

  const handleUpdateClick = (id: string, currentStatus: string) => {
    setEditingId(id);
    setTempStatus(currentStatus);
  };

  const handleSaveClick = async (id: string) => {
    const { error } = await supabase
      .from("action_items")
      .update({ status: tempStatus, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      toast.error("Gagal mengupdate status");
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: tempStatus } : item
      )
    );
    setEditingId(null);
    toast.success("Status berhasil diupdate!");
  };

  const handleCancelClick = () => {
    setEditingId(null);
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-500">Memuat...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Action Items</h1>

      <div className="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">Task</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Dari Rapat</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Assignee</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Tenggat</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
              <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6"><span className="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {items.map((item) => (
              <tr key={item.id} className={editingId === item.id ? "bg-blue-50" : ""}>
                <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">{item.task}</td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{(Array.isArray(item.meetings) ? item.meetings[0]?.title : item.meetings?.title) || "—"}</td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">
                      {((Array.isArray(item.profile) ? item.profile[0]?.name : item.profile?.name) || "U").charAt(0)}
                    </div>
                    {(Array.isArray(item.profile) ? item.profile[0]?.name : item.profile?.name) || "Unknown"}
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-gray-400" />
                    {new Date(item.due_date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm">
                  {editingId === item.id ? (
                    <select
                      value={tempStatus}
                      onChange={(e) => setTempStatus(e.target.value)}
                      className="block w-full rounded-md border-0 py-1.5 pl-3 pr-8 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-primary sm:text-sm sm:leading-6"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Selesai</option>
                      <option value="canceled">Dibatalkan</option>
                    </select>
                  ) : (
                    <span className={cn("inline-flex items-center rounded-full px-2 py-1 text-xs font-medium", statusStyles[item.status])}>
                      {statusLabels[item.status]}
                    </span>
                  )}
                </td>
                <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                  {editingId === item.id ? (
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => handleSaveClick(item.id)} className="text-green-600 hover:text-green-900 p-1" title="Simpan"><Save className="h-5 w-5" /></button>
                      <button onClick={handleCancelClick} className="text-gray-400 hover:text-gray-600 p-1" title="Batal"><X className="h-5 w-5" /></button>
                    </div>
                  ) : (
                    <button onClick={() => handleUpdateClick(item.id, item.status)} className="text-primary hover:text-primary/80">Update</button>
                  )}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="py-12 text-center text-sm text-gray-500">Belum ada action items.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
