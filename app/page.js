import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDown,
  Braces,
  Workflow,
  Database,
  Layers,
  Award,
} from "lucide-react";
import { getProfile, getEntries, metadataFor } from "@/lib/content.mjs";
import PublicShell, { ContactCTA, Socials } from "@/components/PublicShell";
import Projects from "@/components/Projects";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return metadataFor("home");
}
export default async function Home() {
  const [p, items] = await Promise.all([getProfile(), getEntries()]);
  const projects = items.filter((i) => i.kind === "project");
  const services = items.filter((i) => i.kind === "service");
  const achievements = items.filter((i) => i.kind === "achievement");
  const icons = [Braces, Workflow, Database, Layers];
  return (
    <PublicShell profile={p} active="home">
      <section className="container hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="small-line" />
            {p.heroLabel}
          </p>
          <p className="hello">Hello, I’m {p.name || "Your Name"}.</p>
          <h1>
            {p.headline || "AI Engineer & Automation Specialist"}
            <span className="brand-dot">.</span>
          </h1>
          <p className="hero-intro">
            {p.intro ||
              "Building thoughtful systems at the intersection of AI, software, and automation."}
          </p>
          <div className="hero-actions">
            <Link className="button primary" href="#projects">
              {p.primaryLabel || "View projects"} <ArrowDown size={18} />
            </Link>
            <Link className="button secondary" href="/contact">
              {p.secondaryLabel || "Let’s discuss your project"}
              <ArrowUpRight size={18} />
            </Link>
          </div>
          <Socials profile={p} />
        </div>
        <div className="hero-aside">
          {p.photo ? (
            <img
              className="portrait"
              src={`/api/media/${p.photo}`}
              alt={p.name || "Portfolio owner"}
              width="650"
              height="760"
              fetchPriority="high"
            />
          ) : (
            <div className="system-panel">
              <div className="system-top">
                <span>IDEA → IMPLEMENTATION</span>
                <Braces size={20} />
              </div>
              <div className="system-title">
                Thoughtful inputs.
                <br />
                <span>Useful outcomes.</span>
              </div>
              <div className="system-steps">
                {[
                  [
                    "01",
                    "Understand",
                    "The problem, the people, the possibilities.",
                  ],
                  [
                    "02",
                    "Engineer",
                    "Connect intelligence with the right tools.",
                  ],
                  ["03", "Refine", "Test, learn, and make it work better."],
                ].map(([n, title, body]) => (
                  <div key={n}>
                    <span className="step-number">{n}</span>
                    <div>
                      <h3>{title}</h3>
                      <p>{body}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="system-bottom">
                <span>AI</span>
                <span>CODE</span>
                <span>AUTOMATION</span>
              </div>
            </div>
          )}
        </div>
      </section>
      <section id="projects" className="container section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SELECTED WORK</p>
            <h2>{p.projectsHeading}</h2>
          </div>
          <p>
            A closer look at the problems,
            <br />
            the process, and the work.
          </p>
        </div>
        <Projects items={projects} />
      </section>
      {p.showServices && services.length > 0 && (
        <section className="container section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">HOW I CAN HELP</p>
              <h2>{p.servicesHeading}</h2>
            </div>
          </div>
          <div className="services-grid">
            {services.map((s, i) => {
              const Icon = icons[i % icons.length];
              return (
                <article className="service" key={s.id}>
                  <Icon size={29} />
                  <span className="service-number">0{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.data.summary}</p>
                </article>
              );
            })}
          </div>
        </section>
      )}
      {p.showAchievements && achievements.length > 0 && (
        <section className="container section">
          <p className="eyebrow">MILESTONES</p>
          <h2>Always learning. Always building.</h2>
          <div className="achievement-list">
            {achievements.slice(0, 3).map((a) => (
              <div key={a.id}>
                <Award />
                <h3>{a.title}</h3>
                <p>{a.data.organization}</p>
                {a.data.url && (
                  <a
                    href={a.data.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View credential <ArrowUpRight size={16} />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
      <ContactCTA profile={p} />
      {p.name && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: p.name,
              ...(p.headline ? { jobTitle: p.headline } : {}),
              sameAs: [p.github, p.linkedin, p.website].filter(Boolean),
            }).replace(/</g, "\\u003c"),
          }}
        />
      )}
    </PublicShell>
  );
}
