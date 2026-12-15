"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useContext, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { ClerkLoaded, SignedIn, UserButton } from "@clerk/nextjs";
import { ArrowLeft, ExternalLink, Menu } from "lucide-react";
import { brandImage } from "@/asset";

type AdminNavigationContextValue = {
  openSidebar: () => void;
  closeSidebar: () => void;
  sidebarOpen: boolean;
};

const AdminNavigationContext =
  createContext<AdminNavigationContextValue | null>(null);

export function useAdminNavigation() {
  const context = useContext(AdminNavigationContext);
  if (!context) {
    throw new Error("useAdminNavigation must be used within AdminShell");
  }
  return context;
}

export default function AdminShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const navigation = useMemo(
    () => ({
      openSidebar: () => setSidebarOpen(true),
      closeSidebar: () => setSidebarOpen(false),
      sidebarOpen,
    }),
    [sidebarOpen],
  );

  return (
    <AdminNavigationContext.Provider value={navigation}>
      <header className="sticky top-0 z-30 border-b border-line bg-cream-nav/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {pathname === "/admin-studio-annesecret" && (
              <button
                type="button"
                onClick={navigation.openSidebar}
                aria-label="Open admin navigation"
                aria-expanded={sidebarOpen}
                aria-controls="admin-section-sidebar"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-brand-sm border border-line bg-white text-ink-dark shadow-brand-sm transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden />
              </button>
            )}
            <Link
              href="/admin-studio-annesecret"
              className="flex min-w-0 items-center gap-2.5"
            >
              <Image
                src={brandImage}
                alt="Anna's Secrets"
                width={36}
                height={36}
                className="h-9 w-9 shrink-0 rounded-full border border-line object-cover"
              />
              <div className="min-w-0">
                <span className="block truncate text-[15px] font-bold tracking-tight text-ink-dark">
                  Anna&apos;s Secrets
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-brand">
                  Admin Studio
                </span>
              </div>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-2 md:gap-3">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-line bg-white px-3 text-[12px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden sm:inline">View store</span>
              <span className="sm:hidden">Store</span>
            </Link>

            {/* <Link
              href="/studio"
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-3 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover"
            >
              <span className="hidden sm:inline">Sanity Studio</span>
              <span className="sm:hidden">CMS</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </Link> */}

            <ClerkLoaded>
              <SignedIn>
                <UserButton />
              </SignedIn>
            </ClerkLoaded>
          </div>
        </div>
      </header>
      <main className="min-h-[calc(100vh-4rem)]">{children}</main>
    </AdminNavigationContext.Provider>
  );
}
