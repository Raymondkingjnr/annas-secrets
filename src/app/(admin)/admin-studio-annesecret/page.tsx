import { SignInButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Lock } from "lucide-react";
import { getAdminStudioData } from "@/lib/admin-studio";
import AdminWorkspace from "@/components/admin/admin-workspace";

export const dynamic = "force-dynamic";

export default async function AdminStudioPage() {
  const { userId } = await auth();

  if (!userId) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-16">
        <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-10 text-center shadow-brand-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-subtle text-brand">
            <Lock className="h-5 w-5" aria-hidden />
          </div>
          <h1 className="mt-4 text-lg font-bold text-ink-dark">
            Sign in to access Admin Studio
          </h1>
          <p className="mt-1.5 text-[13px] text-ink-light">
            Store orders, catalog management, and store settings are restricted
            to signed-in accounts.
          </p>
          <SignInButton forceRedirectUrl="/admin-studio-annesecret">
            <button
              type="button"
              className="mt-5 rounded-brand-pill bg-brand px-6 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              Sign in
            </button>
          </SignInButton>
        </div>
      </div>
    );
  }

  const initialData = await getAdminStudioData();

  return <AdminWorkspace initialData={initialData} />;
}
