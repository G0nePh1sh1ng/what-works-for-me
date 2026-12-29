import Link from "next/link";

export function PageFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="shell flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5">
        <Link className="font-display text-lg font-bold tracking-tight" href="/">
          What Works for Me
        </Link>
        <nav aria-label="Main" className="flex gap-5 text-[0.95rem]">
          <Link className="hover:underline" href="/sample">
            Sample
          </Link>
          <Link className="hover:underline" href="/method">
            Method
          </Link>
          <Link className="hover:underline" href="/report">
            My report
          </Link>
        </nav>
      </header>
      <main className="shell flex-1 pt-6 pb-20">{children}</main>
      <footer className="shell flex flex-wrap justify-between gap-3 border-t border-rule py-6 text-sm text-soft">
        <span>
          An independent app that reads Hevy data. Not made or endorsed by Hevy.
        </span>
        <Link className="text-link" href="/privacy">
          Privacy
        </Link>
      </footer>
    </div>
  );
}
