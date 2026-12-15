import type { Metadata } from "next";
import { Mulish } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import AdminShell from "@/components/admin/admin-shell";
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

          <AdminShell>{children}</AdminShell>
        </body>
      </html>
    </ClerkProvider>
  );
}
