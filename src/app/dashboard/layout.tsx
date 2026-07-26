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
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar for Desktop */}
      <div className="hidden md:flex md:flex-shrink-0">
        <Sidebar />
      </div>

      {/* Main content area */}
      <div className="flex w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <div className="relative z-10 flex h-16 flex-shrink-0 bg-white border-b border-gray-200">
          <div className="flex flex-1 justify-between px-4 sm:px-6 md:px-8">
            <div className="flex flex-1 items-center">
              {/* Mobile menu button could go here */}
            </div>
            <div className="ml-4 flex items-center md:ml-6 gap-4">
              <span className="text-sm font-medium text-gray-700 hidden sm:block">
                {displayName}
              </span>
              <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold text-gray-600">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <LogoutButton />
            </div>
          </div>
        </div>

        {/* Main Workspace */}
        <main className="relative flex-1 overflow-y-auto focus:outline-none">
          <div className="py-6">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
