"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Users, FileText, CheckSquare, Menu, X, Shield, Crown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase/client";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Meetings", href: "/dashboard/meetings", icon: FileText },
  { name: "Action Items", href: "/dashboard/actions", icon: CheckSquare },
  { name: "Team", href: "/dashboard/team", icon: Users },
];

export function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single()
        .then(({ data }) => {
          if (data?.role === "admin") setIsAdmin(true);
        });
    });
  }, []);

  const adminNav = [
    { name: "Kelola User", href: "/dashboard/admin/users", icon: Crown },
    { name: "Semua Rapat", href: "/dashboard/admin/meetings", icon: FileText },
  ];

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-3 left-3 z-50 md:hidden rounded-lg bg-white/80 p-2 shadow-sm backdrop-blur"
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Overlay mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar transition-transform duration-300 md:relative md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center px-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary-light shadow-lg">
              <span className="text-lg font-bold text-white">M</span>
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">MOM App</span>
              <p className="text-[10px] text-gray-400 leading-tight">Minutes of Meeting</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex flex-1 flex-col overflow-y-auto px-3 py-6">
          <nav className="flex-1 space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-gray-500 mb-3">
              Menu
            </p>
            {navigation.map((item) => {
              const isActive =
                pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    isActive
                      ? "bg-sidebar-active text-white"
                      : "text-gray-400 hover:bg-sidebar-hover hover:text-white",
                    "group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200"
                  )}
                >
                  <item.icon
                    className={cn(
                      isActive ? "text-white" : "text-gray-500 group-hover:text-white",
                      "mr-3 h-5 w-5 flex-shrink-0 transition-colors"
                    )}
                    aria-hidden="true"
                  />
                  {item.name}
                  {isActive && (
                    <span className="ml-auto h-2 w-2 rounded-full bg-secondary" />
                  )}
                </Link>
              );
            })}

            {/* Admin section — only visible to admins */}
            {isAdmin && (
              <>
                <div className="pt-4 pb-1">
                  <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-purple-400">
                    Admin
                  </p>
                </div>
                {adminNav.map((item) => {
                  const isActive =
                    pathname === item.href || pathname?.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        isActive
                          ? "bg-purple-500/20 text-white"
                          : "text-gray-400 hover:bg-sidebar-hover hover:text-white",
                        "group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200"
                      )}
                    >
                      <item.icon
                        className={cn(
                          isActive ? "text-purple-400" : "text-gray-500 group-hover:text-white",
                          "mr-3 h-5 w-5 flex-shrink-0 transition-colors"
                        )}
                        aria-hidden="true"
                      />
                      {item.name}
                      {isActive && (
                        <span className="ml-auto h-2 w-2 rounded-full bg-purple-400" />
                      )}
                    </Link>
                  );
                })}
              </>
            )}
          </nav>

          {/* Bottom branding */}
          <div className="mt-auto border-t border-white/10 pt-4 px-3">
            <p className="text-[10px] text-gray-600 text-center">
              ICC • Indonesian Certification Center
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
