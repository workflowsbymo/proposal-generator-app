import Link from "next/link";
import { appFontClass } from "@/lib/fonts";
import { DashboardNav } from "@/components/dashboard/DashboardNav";
import { SignOutButton } from "@/components/dashboard/SignOutButton";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${appFontClass} min-h-screen bg-tint`}>
      <header className="sticky top-0 z-30 border-b border-rule bg-[rgba(255,255,255,0.85)] backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[72rem] items-center justify-between gap-6 px-6 py-3.5">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="text-[0.95rem] font-semibold tracking-[-0.01em] text-ink">
              Proposals
            </Link>
            <DashboardNav />
          </div>
          <div className="flex items-center gap-5">
            <SignOutButton />
            <Link
              href="/dashboard/proposals/new"
              className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              New proposal
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[72rem] px-6 py-10">{children}</main>
    </div>
  );
}
