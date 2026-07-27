import LogoutButton from "@/components/auth/LogoutButton";
import { Sidebar } from "@/components/layout/Sidebar";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("name, avatar_url")
    .eq("id", user?.id)
    .single();

  const displayName = profile?.name || user?.email?.split("@")[0] || "User";

  return (
    <div className="flex h-screen overflow-hidden bg-gradient-to-br from-[#f0f2f5] to-[#e8ecf1]">
      {/* Sidebar */}
      <Sidebar />

      {/* Main content area */}
      <div className="flex w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <div className="relative z-10 flex h-16 flex-shrink-0 bg-white/80 backdrop-blur-md border-b border-gray-200/60">
          <div className="flex flex-1 justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex flex-1 items-center gap-3">
              {/* Breadcrumb bisa ditambah */}
            </div>
            <div className="ml-4 flex items-center gap-3">
              <span className="hidden sm:block text-sm font-medium text-gray-700">
                {displayName}
              </span>
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-primary-light flex items-center justify-center text-sm font-bold text-white shadow-sm">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <LogoutButton />
            </div>
          </div>
        </div>

        {/* Main Workspace */}
        <main className="relative flex-1 overflow-y-auto focus:outline-none">
          <div className="py-6 sm:py-8">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
