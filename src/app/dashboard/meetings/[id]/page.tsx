"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Plus, Trash2, CheckCircle, Info, MessageSquare, Target, Save, FileDown } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

type Note = {
  id: string;
  category: "info" | "discussion" | "decision";
  content: string;
};

type ActionItem = {
  id: string;
  task: string;
  profile?: Record<string, any>;
  assignee_id: string;
  due_date: string;
};

export default function MeetingDetailPage() {
  const router = useRouter();
  const params = useParams();
  const meetingId = params.id as string;

  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState("");
  const [participants, setParticipants] = useState<string[]>([]);
  const [meetingStatus, setMeetingStatus] = useState<"draft" | "final">("draft");
  const [notes, setNotes] = useState<Note[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadMeeting();
  }, [meetingId]);

  const loadMeeting = async () => {
    try {
      const { data: meeting } = await supabase
        .from("meetings")
        .select("*, meeting_participants(profiles(id, name))")
        .eq("id", meetingId)
        .single();

      if (!meeting) {
        toast.error("Rapat tidak ditemukan");
        router.push("/dashboard/meetings");
        return;
      }

      setMeetingTitle(meeting.title);
      setMeetingDate(meeting.date);
      setMeetingStatus(meeting.status);
      setParticipants(
        meeting.meeting_participants?.map((p: any) => p.profiles?.name).filter(Boolean) || []
      );

      const { data: notesData } = await supabase
        .from("notes")
        .select("*")
        .eq("meeting_id", meetingId)
        .order("sort_order", { ascending: true });

      const { data: actionsData } = await supabase
        .from("action_items")
        .select("id, task, assignee_id, due_date, profiles(name)")
        .eq("meeting_id", meetingId)
        .order("created_at", { ascending: true });

      setNotes(notesData || []);
      setActions(actionsData || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addNote = (category: "info" | "discussion" | "decision") => {
    const id = crypto.randomUUID();
    setNotes([...notes, { id, category, content: "" }]);
    // Auto-save to DB
    supabase.from("notes").insert({
      id,
      meeting_id: meetingId,
      category,
      content: "",
      sort_order: notes.length,
    }).then(() => loadMeeting());
  };

  const updateNote = async (id: string, content: string) => {
    setNotes(notes.map((n) => (n.id === id ? { ...n, content } : n)));
    await supabase
      .from("notes")
      .update({ content, updated_at: new Date().toISOString() })
      .eq("id", id);
  };

  const removeNote = async (id: string) => {
    await supabase.from("notes").delete().eq("id", id);
    setNotes(notes.filter((n) => n.id !== id));
  };

  const addAction = async () => {
    const assigneeEmail = prompt("Masukkan email assignee (kosong = diri sendiri):");
    if (assigneeEmail === null) return; // user cancel
    
    const task = prompt("Deskripsi tugas:");
    if (!task) return;
    
    const dueDate = prompt("Tenggat (YYYY-MM-DD):", new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0]);
    if (!dueDate) return;

    let assigneeId: string;
    if (assigneeEmail && assigneeEmail.includes('@')) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", assigneeEmail)
        .single();
      if (!profile) {
        toast.error("User tidak ditemukan");
        return;
      }
      assigneeId = profile.id;
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      assigneeId = user!.id;
    }

    const { error } = await supabase.from("action_items").insert({
      meeting_id: meetingId,
      task,
      assignee_id: assigneeId,
      due_date: new Date(dueDate).toISOString(),
    });
    
    if (error) throw error;
    toast.success("Action item ditambahkan");
    loadMeeting();
  };

  const handleSaveDraft = async () => {
    setIsSaving(true);
    const r = toast.loading("Menyimpan draft...");
    await supabase
      .from("meetings")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", meetingId);
    setIsSaving(false);
    toast.success("Notulen berhasil disimpan sebagai Draft.", { id: r });
  };

  const handleFinish = async () => {
    setIsSaving(true);
    const r = toast.loading("Memfinalisasi notulen...");

    try {
      // Save all notes content first
      for (const note of notes) {
        if (!note.id.startsWith("new-")) {
          await supabase
            .from("notes")
            .update({ content: note.content, updated_at: new Date().toISOString() })
            .eq("id", note.id);
        }
      }

      const { error } = await supabase
        .from("meetings")
        .update({ status: "final", updated_at: new Date().toISOString() })
        .eq("id", meetingId);

      if (error) throw error;

      setMeetingStatus("final");
      toast.success("Notulen berhasil dikunci menjadi Final! ✅", { id: r });
    } catch (err: any) {
      toast.error(err.message, { id: r });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPDF = async () => {
    const { default: jsPDF } = await import('jspdf');

    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 20;
    const margin = 20;
    const lineHeight = 7;
    const contentWidth = pageWidth - 2 * margin;

    // Helper functions
    const addTitle = (text: string) => {
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(text, margin, y);
      y += 8;
    };

    const addSubtitle = (text: string) => {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100);
      doc.text(text, margin, y);
      y += 5;
    };

    const addSectionHeader = (text: string) => {
      y += 4;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0);
      doc.text(text, margin, y);
      y += 2;
      doc.setDrawColor(200);
      doc.line(margin, y, pageWidth - margin, y);
      y += 6;
    };

    const addNoteItem = (label: string, content: string, color: number[]) => {
      // Check page break
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...color);
      doc.text(label, margin, y);
      y += 4;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(50);
      const lines = doc.splitTextToSize(content, contentWidth - 4);
      doc.text(lines, margin + 2, y);
      y += lines.length * lineHeight + 4;
    };

    const addActionItem = (num: number, task: string, assignee: string, due: string) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0);
      doc.text(`#${num} ${task}`, margin, y);
      y += 5;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100);
      doc.text(`Assignee: ${assignee}  |  Tenggat: ${due}`, margin + 4, y);
      y += 7;
    };

    // --- Build PDF ---
    addTitle(meetingTitle);
    addSubtitle(`${new Date(meetingDate).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })}`);
    addSubtitle(`Peserta: ${participants.length > 0 ? participants.join(', ') : '—'}`);
    addSubtitle('Status: Final');

    addSectionHeader('Catatan Rapat');

    if (notes.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(150);
      doc.text('Tidak ada catatan.', margin + 2, y);
      y += 6;
    } else {
      notes.forEach(note => {
        const color = note.category === 'info' ? [59, 130, 246] : note.category === 'discussion' ? [249, 115, 22] : [34, 197, 94];
        const label = note.category === 'info' ? 'INFORMASI' : note.category === 'discussion' ? 'DISKUSI' : 'KEPUTUSAN';
        addNoteItem(label, note.content, color);
      });
    }

    addSectionHeader('Action Items');

    if (actions.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(150);
      doc.text('Tidak ada action items.', margin + 2, y);
      y += 6;
    } else {
      actions.forEach((a, i) => {
        addActionItem(
          i + 1,
          a.task,
          (a.profile as Record<string, any>)?.name || '—',
          new Date(a.due_date).toLocaleDateString('id-ID', { dateStyle: 'medium' })
        );
      });
    }

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(180);
    doc.text(`Dicetak dari MOM Web App — ${new Date().toLocaleString('id-ID')}`, margin, 290);

    doc.save(`MOM-${meetingTitle.replace(/[^a-z0-9]/gi, '_').substring(0, 40)}.pdf`);
    toast.success('PDF berhasil didownload!');
  };

  const CategoryIcon = ({ category }: { category: string }) => {
    if (category === "info") return <Info className="h-4 w-4 text-blue-500 mt-1" />;
    if (category === "discussion") return <MessageSquare className="h-4 w-4 text-orange-500 mt-1" />;
    return <Target className="h-4 w-4 text-green-500 mt-1" />;
  };

  const categoryLabels = { info: "Informasi", discussion: "Diskusi", decision: "Keputusan" };
  const isFinal = meetingStatus === "final";

  if (loading) {
    return <div className="text-center py-12 text-gray-500">Memuat...</div>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-start justify-between bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{meetingTitle}</h1>
            {isFinal ? (
              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">Final</span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-800">Draft</span>
            )}
          </div>
          <p className="mt-2 text-sm text-gray-500">
            {new Date(meetingDate).toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" })}
          </p>
          <div className="mt-3 flex gap-2 text-sm text-gray-600">
            <strong>Peserta:</strong> {participants.length > 0 ? participants.join(", ") : "-"}
          </div>
        </div>

        <div className="flex gap-3">
          {isFinal ? (
            <button onClick={handleExportPDF}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary/90 transition-colors">
              <FileDown className="h-4 w-4" /> Export PDF
            </button>
          ) : (
            <>
              <button onClick={handleSaveDraft} disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:opacity-50 transition-colors">
                <Save className="h-4 w-4" /> Simpan Draft
              </button>
              <button onClick={handleFinish} disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-colors">
                <CheckCircle className="h-4 w-4" /> Finalisasi Notulen
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notes */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Catatan Rapat</h2>
            {!isFinal && (
              <div className="flex gap-2">
                <button onClick={() => addNote("info")} className="text-xs font-medium bg-blue-50 text-blue-700 px-2 py-1 rounded border border-blue-200 hover:bg-blue-100 transition-colors">+ Info</button>
                <button onClick={() => addNote("discussion")} className="text-xs font-medium bg-orange-50 text-orange-700 px-2 py-1 rounded border border-orange-200 hover:bg-orange-100 transition-colors">+ Diskusi</button>
                <button onClick={() => addNote("decision")} className="text-xs font-medium bg-green-50 text-green-700 px-2 py-1 rounded border border-green-200 hover:bg-green-100 transition-colors">+ Keputusan</button>
              </div>
            )}
          </div>

          <div className={cn("bg-white p-1 rounded-lg shadow-sm border min-h-[300px] transition-colors", isFinal ? "border-gray-200 bg-gray-50/50" : "border-gray-200")}>
            {notes.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">Belum ada catatan.</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notes.map((note) => (
                  <div key={note.id} className="flex gap-3 p-4 hover:bg-gray-50 group transition-colors">
                    <CategoryIcon category={note.category} />
                    <div className="flex-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                        {categoryLabels[note.category]}
                      </span>
                      {isFinal ? (
                        <p className="sm:text-sm text-gray-900 py-1">{note.content}</p>
                      ) : (
                        <textarea
                          value={note.content}
                          onChange={(e) => updateNote(note.id, e.target.value)}
                          placeholder="Ketik catatan di sini..."
                          className="w-full resize-none bg-transparent border-0 p-0 focus:ring-0 sm:text-sm text-gray-900 placeholder:text-gray-400"
                          rows={2}
                        />
                      )}
                    </div>
                    {!isFinal && (
                      <button onClick={() => removeNote(note.id)} className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Items */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Action Items</h2>
            {!isFinal && (
              <button onClick={addAction} className="text-sm font-medium text-primary hover:text-primary/80 flex items-center transition-colors">
                <Plus className="h-4 w-4 mr-1" /> Tambah
              </button>
            )}
          </div>

          <div className="space-y-3">
            {actions.length === 0 ? (
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 text-center text-sm text-gray-500">
                Tidak ada tugas (Action Item) di rapat ini.
              </div>
            ) : (
              actions.map((action, index) => (
                <div key={action.id} className={cn("bg-white p-4 rounded-lg shadow-sm border relative transition-colors", isFinal ? "border-gray-200 bg-gray-50/50" : "border-blue-200")}>
                  <div className={cn("absolute -top-2 -left-2 text-xs font-bold px-2 py-0.5 rounded-full border", isFinal ? "bg-gray-100 text-gray-600 border-gray-200" : "bg-blue-100 text-blue-800 border-blue-200")}>
                    #{index + 1}
                  </div>
                  <div className="space-y-3 mt-2">
                    <p className="text-sm font-medium text-gray-900">{action.task}</p>
                    <div className="flex flex-col gap-1 text-sm text-gray-500">
                      <div><span className="font-semibold">Assignee:</span> {(action.profile as Record<string, any>)?.name || "—"}</div>
                      <div><span className="font-semibold">Tenggat:</span> {new Date(action.due_date).toLocaleDateString("id-ID", { dateStyle: "medium" })}</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
