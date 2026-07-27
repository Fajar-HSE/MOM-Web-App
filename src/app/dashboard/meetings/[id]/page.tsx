"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  Plus, Trash2, CheckCircle, Info, MessageSquare, Target,
  Save, FileDown, UserPlus, Calendar, Clock, X, Users,
  AlertCircle, ChevronDown, Loader2
} from "lucide-react";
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
  const [noteOrder, setNoteOrder] = useState<"newest" | "oldest">("oldest");

  // Modal state
  const [showAddAction, setShowAddAction] = useState(false);
  const [actionForm, setActionForm] = useState({ assigneeId: "", task: "", dueDate: "" });
  const [actionSubmitting, setActionSubmitting] = useState(false);

  // Team members for assignee dropdown
  const [teamMembers, setTeamMembers] = useState<{ id: string; name: string; email: string }[]>([]);

  // Check if current user is admin
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    loadMeeting();
    loadTeamMembers();
    checkAdmin();
  }, [meetingId]);

  const checkAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (profile?.role === "admin") setIsAdmin(true);
  };

  const loadTeamMembers = async () => {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, name, email")
      .order("name", { ascending: true });
    if (profiles) {
      setTeamMembers(profiles as { id: string; name: string; email: string }[]);
    }
  };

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

  const addNote = async (category: "info" | "discussion" | "decision") => {
    const sortOrder = notes.length;
    const newNote = {
      meeting_id: meetingId,
      category,
      content: "",
      sort_order: sortOrder,
    };

    const { data, error } = await supabase
      .from("notes")
      .insert(newNote)
      .select()
      .single();

    if (error) {
      toast.error("Gagal menambah catatan");
      return;
    }

    setNotes([...notes, data]);
    setTimeout(() => {
      const textareas = document.querySelectorAll("textarea");
      const last = textareas[textareas.length - 1];
      if (last) last.focus();
    }, 100);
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
    toast.success("Catatan dihapus");
  };

  const handleAddAction = async () => {
    if (!actionForm.task.trim()) {
      toast.error("Deskripsi tugas harus diisi");
      return;
    }
    if (!actionForm.dueDate) {
      toast.error("Tenggat harus diisi");
      return;
    }

    setActionSubmitting(true);
    try {
      const assigneeId = actionForm.assigneeId || (await supabase.auth.getUser()).data.user?.id;
      if (!assigneeId) {
        toast.error("Gagal menentukan assignee");
        setActionSubmitting(false);
        return;
      }

      const { error } = await supabase.from("action_items").insert({
        meeting_id: meetingId,
        task: actionForm.task,
        assignee_id: assigneeId,
        due_date: new Date(actionForm.dueDate).toISOString(),
      });

      if (error) throw error;

      toast.success("Action item ditambahkan!");
      setShowAddAction(false);
      setActionForm({ assigneeId: "", task: "", dueDate: "" });
      loadMeeting();
    } catch (err: any) {
      toast.error(err.message || "Gagal menambah action item");
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleSaveDraft = async () => {
    setIsSaving(true);
    const r = toast.loading("Menyimpan draft...");
    await supabase
      .from("meetings")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", meetingId);
    setIsSaving(false);
    toast.success("Notulen tersimpan sebagai Draft", { id: r });
  };

  const handleFinish = async () => {
    setIsSaving(true);
    const r = toast.loading("Memfinalisasi notulen...");

    try {
      // Save all notes content first
      for (const note of notes) {
        await supabase
          .from("notes")
          .update({ content: note.content, updated_at: new Date().toISOString() })
          .eq("id", note.id);
      }

      const { error } = await supabase
        .from("meetings")
        .update({ status: "final", updated_at: new Date().toISOString() })
        .eq("id", meetingId);

      if (error) throw error;

      setMeetingStatus("final");
      toast.success("Notulen berhasil difinalisasi! ✅", { id: r });
    } catch (err: any) {
      toast.error(err.message, { id: r });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPDF = async () => {
    const { default: jsPDF } = await import("jspdf");

    const doc = new jsPDF("p", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 20;
    const margin = 20;
    const lineHeight = 7;
    const contentWidth = pageWidth - 2 * margin;

    const addTitle = (text: string) => {
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text(text, margin, y);
      y += 8;
    };
    const addSubtitle = (text: string) => {
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100);
      doc.text(text, margin, y);
      y += 5;
    };
    const addSection = (text: string) => {
      y += 4;
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(0);
      doc.text(text, margin, y);
      y += 2;
      doc.setDrawColor(200);
      doc.line(margin, y, pageWidth - margin, y);
      y += 6;
    };
    const addNote = (label: string, content: string, color: readonly [number, number, number]) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(...color);
      doc.text(label, margin, y); y += 4;
      doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(50);
      const lines = doc.splitTextToSize(content, contentWidth - 4);
      doc.text(lines, margin + 2, y); y += lines.length * lineHeight + 4;
    };
    const addAction = (num: number, task: string, assignee: string, due: string) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(0);
      doc.text(`#${num} ${task}`, margin, y); y += 5;
      doc.setFontSize(9); doc.setFont("helvetica", "normal"); doc.setTextColor(100);
      doc.text(`Assignee: ${assignee}  |  Tenggat: ${due}`, margin + 4, y); y += 7;
    };

    addTitle(meetingTitle);
    addSubtitle(`${new Date(meetingDate).toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" })}`);
    addSubtitle(`Peserta: ${participants.length > 0 ? participants.join(", ") : "—"}`);
    addSubtitle("Status: Final");
    addSection("Catatan Rapat");
    if (notes.length === 0) {
      doc.setFontSize(10); doc.setTextColor(150);
      doc.text("Tidak ada catatan.", margin + 2, y); y += 6;
    } else {
      notes.forEach((note) => {
        const color = note.category === "info" ? [59, 130, 246] as const : note.category === "discussion" ? [249, 115, 22] as const : [34, 197, 94] as const;
        const label = note.category === "info" ? "INFORMASI" : note.category === "discussion" ? "DISKUSI" : "KEPUTUSAN";
        addNote(label, note.content, color);
      });
    }
    addSection("Action Items");
    if (actions.length === 0) {
      doc.setFontSize(10); doc.setTextColor(150);
      doc.text("Tidak ada action items.", margin + 2, y); y += 6;
    } else {
      actions.forEach((a, i) => {
        addAction(i + 1, a.task, (a.profile as Record<string, any>)?.name || "—", new Date(a.due_date).toLocaleDateString("id-ID", { dateStyle: "medium" }));
      });
    }
    doc.setFontSize(8); doc.setTextColor(180);
    doc.text(`Dicetak dari MOM Web App — ${new Date().toLocaleString("id-ID")}`, margin, 290);
    doc.save(`MOM-${meetingTitle.replace(/[^a-z0-9]/gi, "_").substring(0, 40)}.pdf`);
    toast.success("PDF berhasil didownload!");
  };

  const categoryConfig = {
    info: { icon: Info, color: "blue", label: "Informasi", bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-800", dot: "bg-blue-500" },
    discussion: { icon: MessageSquare, color: "orange", label: "Diskusi", bg: "bg-orange-50", border: "border-orange-200", text: "text-orange-800", dot: "bg-orange-500" },
    decision: { icon: Target, color: "green", label: "Keputusan", bg: "bg-green-50", border: "border-green-200", text: "text-green-800", dot: "bg-green-500" },
  };

  const isFinal = meetingStatus === "final";

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-gray-500">Memuat rapat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      {/* ========== HEADER CARD ========== */}
      <div className="glass-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">
                {meetingTitle}
              </h1>
              {isFinal ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 border border-green-200 whitespace-nowrap">
                  <CheckCircle className="h-3 w-3" /> Final
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-yellow-50 px-3 py-1 text-xs font-semibold text-yellow-700 border border-yellow-200 whitespace-nowrap">
                  <AlertCircle className="h-3 w-3" /> Draft
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-gray-400" />
                {new Date(meetingDate).toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-gray-400" />
                {new Date(meetingDate).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-gray-400" />
                {participants.length > 0 ? participants.join(", ") : "—"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {isFinal ? (
              <button onClick={handleExportPDF}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 hover:bg-primary-dark transition-all active:scale-95">
                <FileDown className="h-4 w-4" /> Export PDF
              </button>
            ) : (
              <>
                <button onClick={handleSaveDraft} disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-50 transition-all">
                  <Save className="h-4 w-4" /> Simpan Draft
                </button>
                <button onClick={handleFinish} disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-green-500 to-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-green-500/25 hover:from-green-600 hover:to-green-700 disabled:opacity-50 transition-all active:scale-95">
                  <CheckCircle className="h-4 w-4" /> Finalisasi
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ========== MAIN GRID ========== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ===== NOTES ===== */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Catatan Rapat</h2>
            {!isFinal && (
              <div className="flex gap-1.5">
                <button onClick={() => addNote("info")}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors">
                  <Plus className="h-3 w-3" /> Info
                </button>
                <button onClick={() => addNote("discussion")}
                  className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 border border-orange-200 hover:bg-orange-100 transition-colors">
                  <Plus className="h-3 w-3" /> Diskusi
                </button>
                <button onClick={() => addNote("decision")}
                  className="inline-flex items-center gap-1 rounded-lg bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 border border-green-200 hover:bg-green-100 transition-colors">
                  <Plus className="h-3 w-3" /> Keputusan
                </button>
              </div>
            )}
          </div>

          <div className={cn(
            "rounded-xl border bg-white overflow-hidden transition-all",
            isFinal ? "border-gray-200 opacity-90" : "border-gray-200 shadow-sm"
          )}>
            {notes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <div className="mb-3 text-4xl">📝</div>
                <p className="text-sm font-medium text-gray-700">Belum ada catatan</p>
                <p className="mt-1 text-xs text-gray-400 max-w-xs">
                  {isFinal ? "Notulen ini tidak memiliki catatan." : "Klik Info, Diskusi, atau Keputusan untuk mulai mencatat."}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {[...notes]
                  .sort((a, b) => noteOrder === "newest"
                    ? (b as any).created_at?.localeCompare((a as any).created_at || "") || 0
                    : 0
                  )
                  .map((note) => {
                    const cfg = categoryConfig[note.category];
                    const Icon = cfg.icon;
                    return (
                      <div key={note.id} className="group relative flex gap-4 p-4 sm:px-6 sm:py-5 hover:bg-gray-50/50 transition-colors">
                        {/* Category indicator line */}
                        <div className={cn("absolute left-0 top-0 bottom-0 w-1 rounded-r-full transition-colors", isFinal ? cfg.bg : "group-hover:opacity-80", cfg.bg)} />

                        <div className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-lg border", cfg.border, cfg.bg)}>
                          <Icon className={cn("h-4 w-4", cfg.text)} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={cn("text-[10px] font-bold uppercase tracking-wider", cfg.text)}>
                              {cfg.label}
                            </span>
                          </div>
                          {isFinal ? (
                            <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                              {note.content || <span className="text-gray-300 italic">—</span>}
                            </p>
                          ) : (
                            <textarea
                              value={note.content}
                              onChange={(e) => updateNote(note.id, e.target.value)}
                              placeholder="Ketik catatan di sini..."
                              className="w-full resize-none bg-transparent border-0 p-0 focus:ring-0 text-sm text-gray-800 placeholder:text-gray-300 leading-relaxed"
                              rows={Math.max(2, note.content.split("\n").length)}
                            />
                          )}
                        </div>

                        {!isFinal && (
                          <button
                            onClick={() => removeNote(note.id)}
                            className="opacity-0 group-hover:opacity-100 flex-none self-start p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                            title="Hapus catatan"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Note ordering toggle (only when notes > 1) */}
          {notes.length > 1 && !isFinal && (
            <button
              onClick={() => setNoteOrder(noteOrder === "oldest" ? "newest" : "oldest")}
              className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
            >
              <ChevronDown className="h-3 w-3" />
              {noteOrder === "oldest" ? "Terlama dulu" : "Terbaru dulu"}
            </button>
          )}
        </div>

        {/* ===== ACTION ITEMS ===== */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Action Items</h2>
            {!isFinal && (
              <button
                onClick={() => setShowAddAction(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
              >
                <Plus className="h-3 w-3" /> Tambah
              </button>
            )}
          </div>

          <div className="space-y-3">
            {actions.length === 0 ? (
              <div className="glass-card rounded-xl p-8 text-center">
                <div className="mb-2 text-3xl">🎯</div>
                <p className="text-sm font-medium text-gray-700">Belum ada tugas</p>
                <p className="mt-1 text-xs text-gray-400">
                  {isFinal ? "Tidak ada action items di rapat ini." : "Tambah action item untuk tim."}
                </p>
              </div>
            ) : (
              actions.map((action, index) => (
                <div
                  key={action.id}
                  className={cn(
                    "relative rounded-xl border p-4 transition-all hover:shadow-md",
                    isFinal ? "bg-white/50 border-gray-200" : "bg-white border-l-4 border-l-secondary shadow-sm"
                  )}
                >
                  <div className={cn(
                    "absolute -top-2 -left-2 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shadow-sm",
                    isFinal ? "bg-gray-100 text-gray-500" : "bg-secondary text-white"
                  )}>
                    {index + 1}
                  </div>
                  <div className="mt-1 space-y-3">
                    <p className="text-sm font-semibold text-gray-900 leading-snug pr-2">
                      {action.task}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <UserPlus className="h-3 w-3" />
                        {(action.profile as Record<string, any>)?.name || "—"}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(action.due_date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ========== ADD ACTION MODAL ========== */}
      {showAddAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-overlay" onClick={() => setShowAddAction(false)}>
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Tambah Action Item</h3>
              <button
                onClick={() => setShowAddAction(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi Tugas *</label>
                <textarea
                  value={actionForm.task}
                  onChange={(e) => setActionForm({ ...actionForm, task: e.target.value })}
                  placeholder="Jelaskan tugas yang perlu dikerjakan..."
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
                  rows={3}
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assignee</label>
                <select
                  value={actionForm.assigneeId}
                  onChange={(e) => setActionForm({ ...actionForm, assigneeId: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all bg-white"
                >
                  <option value="">— Diri sendiri —</option>
                  {teamMembers
                    .filter((m) => m.name)
                    .map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name} {member.email ? `(${member.email})` : ""}
                      </option>
                    ))}
                </select>
                <p className="mt-1 text-[10px] text-gray-400">
                  Pilih anggota tim atau kosongkan untuk diri sendiri
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tenggat *</label>
                <input
                  type="date"
                  value={actionForm.dueDate}
                  onChange={(e) => setActionForm({ ...actionForm, dueDate: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddAction}
                disabled={actionSubmitting}
                className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 hover:bg-primary-dark disabled:opacity-50 transition-all active:scale-95"
              >
                {actionSubmitting ? "Menyimpan..." : "Tambah Tugas"}
              </button>
              <button
                onClick={() => setShowAddAction(false)}
                className="rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-200 transition-all"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
