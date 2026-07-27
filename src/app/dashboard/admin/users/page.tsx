"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "react-hot-toast";
import { Shield, Loader2, Search, Crown, Users, Calendar, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Profile = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "host" | "member";
  created_at: string;
};

const roleConfig = {
  admin: { label: "Admin", bg: "bg-purple-100", text: "text-purple-800", dot: "bg-purple-500", icon: Crown },
  host: { label: "Host", bg: "bg-blue-100", text: "text-blue-800", dot: "bg-blue-500", icon: Shield },
  member: { label: "Member", bg: "bg-gray-100", text: "text-gray-700", dot: "bg-gray-400", icon: Users },
};

export default function AdminUsersPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [promoting, setPromoting] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    checkAdmin();
  }, []);

  const checkAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setCurrentUserId(user.id);

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role === "admin") {
      setIsAdmin(true);
      loadProfiles();
    } else {
      setLoading(false);
    }
  };

  const loadProfiles = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: true });

    setProfiles((data || []) as Profile[]);
    setLoading(false);
  };

  const updateRole = async (userId: string, newRole: "admin" | "host" | "member") => {
    setPromoting(userId);
    const { error } = await supabase
      .from("profiles")
      .update({ role: newRole })
      .eq("id", userId);

    if (error) {
      toast.error("Gagal mengubah role");
    } else {
      toast.success(`Role berhasil diubah!`);
      loadProfiles();
    }
    setPromoting(null);
  };

  const toggleRole = (currentRole: string): "admin" | "host" | "member" => {
    if (currentRole === "admin") return "member";
    if (currentRole === "host") return "admin";
    return "host";
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Hapus user "${userName}"? Semua data terkait akan ikut terhapus.`)) return;

    setDeleting(userId);
    try {
      const res = await fetch("/api/admin/delete-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus");
      toast.success(`User ${userName} berhasil dihapus`);
      loadProfiles();
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus user");
    } finally {
      setDeleting(null);
    }
  };

  const filtered = profiles.filter(
    (p) =>
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (!isAdmin && !loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="mx-auto mb-4 text-5xl">🔒</div>
          <h2 className="text-lg font-bold text-gray-900">Akses Terbatas</h2>
          <p className="mt-2 text-sm text-gray-500">Halaman ini hanya untuk Admin.</p>
        </div>
      </div>
    );
  }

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
            <h1 className="text-2xl font-bold text-gray-900">Kelola Admin</h1>
            <span className="rounded-full bg-purple-100 px-3 py-0.5 text-xs font-semibold text-purple-700 border border-purple-200">
              Admin
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {profiles.length} pengguna terdaftar
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email..."
            className="w-full rounded-xl border border-gray-300 pl-10 pr-4 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        {(["admin", "host", "member"] as const).map((role) => {
          const cfg = roleConfig[role];
          const count = profiles.filter((p) => p.role === role).length;
          return (
            <div key={role} className="rounded-xl bg-white p-4 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2">
                <cfg.icon className={cn("h-5 w-5", role === "admin" ? "text-purple-600" : role === "host" ? "text-blue-600" : "text-gray-600")} />
                <span className="text-xl font-bold text-gray-900">{count}</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">{cfg.label}</p>
            </div>
          );
        })}
      </div>

      {/* Info card */}
      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
        <strong>⚠️ Kelola pengguna:</strong> Klik tombol role untuk naik/turunkan jabatan. <strong>Hapus</strong> untuk menghapus user permanen. Kamu tidak bisa menghapus dirimu sendiri.
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl bg-white border border-gray-200 shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">User</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Email</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Role</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Bergabung</th>
                <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((profile) => {
                const cfg = roleConfig[profile.role];
                const Icon = cfg.icon;
                return (
                  <tr key={profile.id} className={cn("hover:bg-gray-50/50 transition-colors", profile.id === currentUserId && "bg-primary/5")}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white shadow-sm",
                          profile.role === "admin"
                            ? "bg-gradient-to-br from-purple-500 to-purple-600"
                            : profile.role === "host"
                              ? "bg-gradient-to-br from-blue-500 to-blue-600"
                              : "bg-gradient-to-br from-primary to-primary-light"
                        )}>
                          {(profile.name || "?").charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-semibold text-gray-900">
                          {profile.name || "Tanpa Nama"}
                          {profile.id === currentUserId && (
                            <span className="ml-2 text-[10px] text-primary font-medium">(Kamu)</span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {profile.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold", cfg.bg, cfg.text)}>
                        <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} />
                        <Icon className="h-3 w-3" />
                        {cfg.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3 w-3" />
                        {new Date(profile.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Role toggle */}
                        {profile.id === currentUserId ? (
                          <span className="text-xs text-gray-400 italic">Dirimu</span>
                        ) : profile.role === "admin" ? (
                          <button
                            onClick={() => updateRole(profile.id, "member")}
                            disabled={promoting === profile.id}
                            className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 border border-red-200 disabled:opacity-50 transition-all"
                          >
                            {promoting === profile.id ? "..." : "Turunkan"}
                          </button>
                        ) : (
                          <button
                            onClick={() => updateRole(profile.id, toggleRole(profile.role))}
                            disabled={promoting === profile.id}
                            className={cn(
                              "rounded-lg px-3 py-1.5 text-xs font-semibold border disabled:opacity-50 transition-all",
                              profile.role === "host"
                                ? "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
                                : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                            )}
                          >
                            {promoting === profile.id
                              ? "..."
                              : profile.role === "host"
                                ? "Jadikan Admin"
                                : "Jadikan Host"}
                          </button>
                        )}

                        {/* Delete — only for non-self, non-admin users */}
                        {profile.id !== currentUserId && (
                          <button
                            onClick={() => handleDeleteUser(profile.id, profile.name || profile.email)}
                            disabled={deleting === profile.id}
                            className="rounded-lg p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                            title="Hapus user"
                          >
                            {deleting === profile.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="p-12 text-center">
            <p className="text-sm text-gray-500">Tidak ada pengguna ditemukan.</p>
          </div>
        )}
      </div>
    </div>
  );
}
