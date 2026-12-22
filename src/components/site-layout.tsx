import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link aria-label="Plateau Radar home" className="brand" href="/">
        <span aria-hidden="true" className="brand-mark">
          R
        </span>
        <span>PLATEAU RADAR</span>
      </Link>
      <nav aria-label="Main navigation" className="nav-links">
        <Link className="optional-link" href="/dashboard">
          Dashboard
        </Link>
        <Link className="optional-link" href="/privacy">
          Privacy
        </Link>
        <Link href="/connect">Connect</Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>Built as a Hevy Labs starter. No Hevy branding or logos.</span>
      <Link className="text-link" href="/privacy">
        Privacy and data
      </Link>
    </footer>
  );
}

export function PageFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}
