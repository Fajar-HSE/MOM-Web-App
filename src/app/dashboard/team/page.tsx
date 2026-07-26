"use client";

import { useEffect, useState } from "react";
import { Mail, Shield, User, UserPlus } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

type Profile = {
  id: string;
  name: string;
  email?: string;
  role: string;
};

const roleColors: Record<string, string> = {
  admin: "bg-purple-100 text-purple-700",
  host: "bg-blue-100 text-blue-700",
  member: "bg-gray-100 text-gray-600",
};

export default function TeamPage() {
  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteLoading, setInviteLoading] = useState(false);

  useEffect(() => {
    loadTeam();
  }, []);

  const loadTeam = async () => {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("*")
      .order("name", { ascending: true });

    // Get emails from auth
    const { data: { user } } = await supabase.auth.getUser();
    const currentUserEmail = user?.email;

    setMembers((profiles || []).map((p: any) => ({
      ...p,
      email: currentUserEmail || "—",
    })));
    setLoading(false);
  };

  const handleInvite = async () => {
    const email = prompt("Masukkan email anggota yang akan diundang:");
    if (!email || !email.includes("@")) {
      if (email) toast.error("Format email tidak valid");
      return;
    }

    setInviteLoading(true);
    try {
      const res = await fetch("/api/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengundang");
      toast.success(`Undangan dikirim ke ${email}`);
    } catch (err: any) {
      toast.error(err.message || "Gagal mengundang");
    } finally {
      setInviteLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-500">Memuat...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Tim</h1>
        <button
          onClick={handleInvite}
          disabled={inviteLoading}
          className="inline-flex items-center rounded-md bg-primary px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          <UserPlus className="h-4 w-4 mr-1" /> Undang Anggota
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {members.length === 0 ? (
          <div className="col-span-full rounded-lg bg-white p-12 shadow-sm ring-1 ring-gray-200 text-center">
            <p className="text-gray-500">Belum ada anggota tim.</p>
          </div>
        ) : (
          members.map((member) => (
            <div
              key={member.id}
              className="relative flex items-center gap-x-4 rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200 hover:shadow-md transition-shadow"
            >
              <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-gray-100">
                <span className="text-lg font-bold text-gray-600">
                  {(member.name || "?").charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="min-w-0 flex-auto">
                <p className="text-sm font-semibold leading-6 text-gray-900">
                  {member.name || "Tanpa Nama"}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                  <Mail className="h-3 w-3" />
                  {member.email}
                </p>
              </div>
              <div className="flex flex-none items-center gap-x-2">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium",
                    roleColors[member.role] || roleColors.member
                  )}
                >
                  <Shield className="h-3 w-3 mr-1" />
                  {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
