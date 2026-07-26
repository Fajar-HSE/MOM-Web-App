"use client";

import { useState } from "react";
import { createMeeting } from "@/lib/supabase/queries";
import { supabase } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

export default function CreateMeetingPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [participantEmails, setParticipantEmails] = useState<string[]>([""]);
  const [loading, setLoading] = useState(false);

  const addParticipantField = () => {
    setParticipantEmails([...participantEmails, ""]);
  };

  const updateParticipantEmail = (index: number, value: string) => {
    const updated = [...participantEmails];
    updated[index] = value;
    setParticipantEmails(updated);
  };

  const removeParticipantField = (index: number) => {
    if (participantEmails.length === 1) return;
    setParticipantEmails(participantEmails.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Resolve participant emails to user IDs
      const validEmails = participantEmails.filter(e => e.trim());
      let participantIds: string[] = [];

      if (validEmails.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id")
          .in("email", validEmails);
        participantIds = (profiles || []).map(p => p.id);
      }

      await createMeeting({
        title,
        date: new Date(date).toISOString(),
        created_by: user.id,
        participant_ids: participantIds,
      });

      toast.success("Rapat berhasil dibuat!");
      router.push("/dashboard/meetings");
    } catch (err: any) {
      toast.error(err.message || "Gagal membuat rapat");
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Buat Meeting Baru</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700">
            Judul Rapat
          </label>
          <input
            id="title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-primary sm:text-sm"
            placeholder="Contoh: Weekly Sync HR"
          />
        </div>

        <div>
          <label htmlFor="date" className="block text-sm font-medium text-gray-700">
            Tanggal & Waktu
          </label>
          <input
            id="date"
            type="datetime-local"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-primary sm:text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Peserta (email)
          </label>
          <div className="mt-1 space-y-2">
            {participantEmails.map((email, index) => (
              <div key={index} className="flex gap-2 items-center">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => updateParticipantEmail(index, e.target.value)}
                  placeholder="email peserta..."
                  className="block w-full rounded-md border-0 py-1.5 px-3 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-primary sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeParticipantField(index)}
                  className="p-2 text-gray-400 hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addParticipantField}
            className="mt-2 flex items-center gap-1 text-sm text-primary hover:text-primary/80"
          >
            <Plus className="h-4 w-4" /> Tambah Peserta
          </button>
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {loading ? "Menyimpan..." : "Buat Meeting"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 transition-colors"
          >
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}
