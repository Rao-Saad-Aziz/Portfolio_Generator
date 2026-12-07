import Link from "next/link";
import {
  ArrowUpRight,
  GitBranch,
  BriefcaseBusiness,
  Mail,
  Code2,
} from "lucide-react";
export function Socials({ profile }) {
  return (
    <div className="socials">
      {profile.github && (
        <a
          href={profile.github}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
        >
          <GitBranch size={20} />
        </a>
      )}
      {profile.linkedin && (
        <a
          href={profile.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn"
        >
          <BriefcaseBusiness size={20} />
        </a>
      )}
      {profile.email && (
        <a href={`mailto:${profile.email}`} aria-label="Email">
          <Mail size={20} />
        </a>
      )}
      {profile.website && (
        <a
          href={profile.website}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Website"
        >
          <ArrowUpRight size={20} />
        </a>
      )}
    </div>
  );
}
export default function PublicShell({ profile, children, active }) {
  const name = profile.name || "Your Name";
  return (
    <div className={`site accent-${profile.accent}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header container">
        <Link href="/" className="wordmark">
          <span className="mark">
            <Code2 size={23} />
          </span>
          <span>
            {name}
            <span className="brand-dot">.</span>
          </span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/" aria-current={active === "home" ? "page" : undefined}>
            Home
          </Link>
          <Link
            href="/about"
            aria-current={active === "about" ? "page" : undefined}
          >
            About
          </Link>
          <Link
            href="/contact"
            className="nav-contact"
            aria-current={active === "contact" ? "page" : undefined}
          >
            Let’s talk <ArrowUpRight size={16} />
          </Link>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer className="container site-footer">
        <div>
          <Link className="footer-name" href="/">
            {name}
            <span className="brand-dot">.</span>
          </Link>
          <p>{profile.footer || profile.headline}</p>
        </div>
        <Socials profile={profile} />
        <small>
          © {new Date().getFullYear()} {name}
        </small>
      </footer>
    </div>
  );
}
export function ContactCTA({ profile }) {
  return (
    <section className="container">
      <div className="contact-cta">
        <span className="eyebrow">HAVE SOMETHING IN MIND?</span>
        <div>
          <h2>{profile.contactHeading}</h2>
          <Link href="/contact" className="button primary">
            {profile.secondaryLabel || "Let’s talk"} <ArrowUpRight size={19} />
          </Link>
        </div>
      </div>
    </section>
  );
}
