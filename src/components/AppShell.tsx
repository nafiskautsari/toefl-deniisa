import Link from "next/link";
import type { ReactNode } from "react";
import { Heart } from "./ui/Heart";
import { personal } from "@/config/personal";

/** Layout for every page except the test runner. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-linear-to-b from-pink-soft via-white to-white">
      <header className="border-b border-pink-tint/80 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/home" className="flex items-center gap-2 font-semibold text-ink">
            <Heart size={18} />
            <span>TOEFL Tryout</span>
            <span className="hidden text-sm font-normal text-muted sm:inline">· for {personal.herName}</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <NavLink href="/home">Home</NavLink>
            <NavLink href="/practice">Practice</NavLink>
            <NavLink href="/history">History</NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">{children}</main>
      <footer className="py-6 text-center text-xs text-muted">
        Made with <Heart size={12} className="mx-0.5 align-[-1px]" /> by {personal.fromName} · Scores are estimates, not
        official ETS scores.
      </footer>
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="rounded-lg px-3 py-1.5 text-muted transition-colors hover:bg-pink-soft hover:text-pink-strong">
      {children}
    </Link>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-white p-6 shadow-sm ${className}`}>{children}</div>;
}
