"use client";

import { useEffect, useState } from "react";
import { Mail, Shield, UserPlus, X, Loader2, Clock, Trash2, Crown } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

type Profile = {
  id: string;
  name: string;
  email?: string;
  role: string;
};

const roleConfig: Record<string, { label: string; bg: string; text: string; icon: any }> = {
  admin: { label: "Admin", bg: "bg-purple-50", text: "text-purple-700", icon: Crown },
  host: { label: "Host", bg: "bg-blue-50", text: "text-blue-700", icon: Shield },
  member: { label: "Member", bg: "bg-gray-100", text: "text-gray-600", icon: Shield },
};

const roleOptions = [
  { value: "member", label: "Member" },
  { value: "host", label: "Host" },
  { value: "admin", label: "Admin" },
];

export default function TeamPage() {
  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    checkUser();
    loadTeam();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setCurrentUserId(user.id);
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (profile?.role === "admin") setIsAdmin(true);
  };

  const loadTeam = async () => {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("*")
      .order("name", { ascending: true });

    setMembers((profiles || []).map((p: any) => ({
      ...p,
      email: p.email || "—",
    })));
    setLoading(false);
  };

  const handleInvite = async () => {
    if (!inviteEmail || !inviteEmail.includes("@")) {
      toast.error("Masukkan email yang valid");
      return;
    }

    setInviteLoading(true);
    try {
      const res = await fetch("/api/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengundang");

      toast.success(`Undangan ${inviteRole} dikirim ke ${inviteEmail} ✉️`);
      setShowInviteModal(false);
      setInviteEmail("");
      setInviteRole("member");
      loadTeam();
    } catch (err: any) {
      toast.error(err.message || "Gagal mengundang");
    } finally {
      setInviteLoading(false);
    }
  };

  const handleDeleteMember = async (memberId: string, memberName: string) => {
    if (!confirm(`Hapus anggota "${memberName}" dari tim? Tindakan ini tidak bisa dibatalkan.`)) return;

    setDeleting(memberId);
    try {
      // Delete from auth.users using service role API
      const res = await fetch("/api/admin/delete-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: memberId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus");

      toast.success(`Anggota ${memberName} berhasil dihapus`);
      loadTeam();
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus anggota");
    } finally {
      setDeleting(null);
    }
  };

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
          <h1 className="text-2xl font-bold text-gray-900">Tim</h1>
          <p className="mt-1 text-sm text-gray-500">
            {members.length} anggota tim
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowInviteModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-light px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:from-primary-dark hover:to-primary transition-all active:scale-95"
          >
            <UserPlus className="h-4 w-4" />
            Undang Anggota
          </button>
        )}
      </div>

      {/* Member Grid */}
      {members.length === 0 ? (
        <div className="glass-card rounded-2xl p-16 text-center shadow-sm">
          <div className="mx-auto mb-4 text-5xl">👥</div>
          <h3 className="text-base font-semibold text-gray-900">Belum ada anggota</h3>
          <p className="mt-2 text-sm text-gray-500 max-w-xs mx-auto">
            Undang anggota tim untuk mulai berkolaborasi.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => {
            const role = roleConfig[member.role] || roleConfig.member;
            const Icon = role.icon;
            return (
              <div
                key={member.id}
                className={cn(
                  "group relative rounded-xl bg-white p-5 shadow-sm border transition-all hover:shadow-md hover:-translate-y-0.5",
                  member.id === currentUserId ? "border-primary/30 ring-1 ring-primary/10" : "border-gray-100"
                )}
              >
                {member.id === currentUserId && (
                  <span className="absolute top-2 right-2 text-[9px] font-semibold text-primary bg-primary/5 px-1.5 py-0.5 rounded">
                    KAMU
                  </span>
                )}

                {/* Delete button — only admin and not self */}
                {isAdmin && member.id !== currentUserId && (
                  <button
                    onClick={() => handleDeleteMember(member.id, member.name || member.email || "")}
                    disabled={deleting === member.id}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                    title="Hapus anggota"
                  >
                    {deleting === member.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </button>
                )}

                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-sm",
                    member.role === "admin"
                      ? "bg-gradient-to-br from-purple-500 to-purple-600"
                      : member.role === "host"
                        ? "bg-gradient-to-br from-blue-500 to-blue-600"
                        : "bg-gradient-to-br from-primary to-primary-light"
                  )}>
                    <span className="text-base font-bold text-white">
                      {(member.name || "?").charAt(0).toUpperCase()}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {member.name || "Tanpa Nama"}
                      </p>
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold", role.bg, role.text)}>
                        <Icon className="h-2.5 w-2.5" />
                        {role.label}
                      </span>
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500 truncate">
                      <Mail className="h-3 w-3 shrink-0" />
                      {member.email}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===== INVITE MODAL ===== */}
      {showInviteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-overlay"
          onClick={() => setShowInviteModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <UserPlus className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Undang Anggota</h3>
                  <p className="text-xs text-gray-500">Kirim undangan via email</p>
                </div>
              </div>
              <button
                onClick={() => setShowInviteModal(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Alamat Email
                </label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="nama@email.com"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && handleInvite()}
                  className="block w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Role
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {roleOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setInviteRole(opt.value)}
                      className={cn(
                        "rounded-xl px-3 py-2.5 text-sm font-semibold border transition-all",
                        inviteRole === opt.value
                          ? opt.value === "admin"
                            ? "bg-purple-50 border-purple-300 text-purple-700 ring-2 ring-purple-200"
                            : opt.value === "host"
                              ? "bg-blue-50 border-blue-300 text-blue-700 ring-2 ring-blue-200"
                              : "bg-gray-50 border-gray-300 text-gray-700 ring-2 ring-gray-200"
                          : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-gray-400">
                  Anggota baru langsung mendapat akses sesuai role yang dipilih.
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 border border-blue-100 p-4">
                <p className="text-xs text-blue-700 leading-relaxed">
                  ✉️ Email dikirim → klik tautan → buat password → login sebagai <strong>{roleOptions.find(o => o.value === inviteRole)?.label}</strong>.
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleInvite}
                disabled={inviteLoading || !inviteEmail}
                className="flex-1 rounded-xl bg-gradient-to-r from-primary to-primary-light px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 hover:from-primary-dark hover:to-primary disabled:opacity-50 transition-all active:scale-95"
              >
                {inviteLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mengirim...
                  </span>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 inline mr-1.5" />
                    Kirim Undangan
                  </>
                )}
              </button>
              <button
                onClick={() => setShowInviteModal(false)}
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
