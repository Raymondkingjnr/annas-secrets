import type { Metadata } from "next";
import { Mulish } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import {
  ClerkLoaded,
  ClerkProvider,
  SignedIn,
  UserButton,
} from "@clerk/nextjs";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { brandImage } from "@/asset";
import Toast from "@/components/toast";
import { cn } from "@/lib/utils";
import "@/app/(web)/globals.css";

const mulish = Mulish({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-mulish",
});

export const metadata: Metadata = {
  title: "Admin Studio | Anna's Secrets",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider dynamic>
      <html lang="en">
        <body
          className={cn(
            mulish.variable,
            "min-h-screen bg-cream-page text-ink-dark antialiased",
          )}
        >
          <Toast />

          <header className="sticky top-0 z-30 border-b border-line bg-cream-nav/95 backdrop-blur">
            <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 md:px-6">
              <div className="flex min-w-0 items-center gap-3">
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

                <Link
                  href="/studio"
                  className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-3 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover"
                >
                  <span className="hidden sm:inline">Sanity Studio</span>
                  <span className="sm:hidden">CMS</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </Link>

                <ClerkLoaded>
                  <SignedIn>
                    <UserButton />
                  </SignedIn>
                </ClerkLoaded>
              </div>
            </div>
          </header>

          <main className="min-h-[calc(100vh-4rem)]">{children}</main>
        </body>
      </html>
    </ClerkProvider>
  );
}
