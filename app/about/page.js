import { Download, ArrowUpRight } from "lucide-react";
import { getProfile, getEntries, metadataFor } from "@/lib/content.mjs";
import PublicShell, { ContactCTA } from "@/components/PublicShell";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return metadataFor("about", "/about");
}
export default async function About() {
  const [p, items] = await Promise.all([getProfile(), getEntries()]);
  const skills = items.filter((i) => i.kind === "skill");
  const categories = [
    ...new Set(skills.map((i) => i.data.category || "Skills")),
  ];
  return (
    <PublicShell profile={p} active="about">
      <section className="container page-intro">
        <p className="eyebrow">ABOUT</p>
        <h1>{p.aboutHeading}</h1>
        <div className="about-grid">
          <div>
            <p className="lead preserve">
              {p.bio || "A personal introduction will be shared here soon."}
            </p>
            {p.location && <p className="muted">Based in {p.location}</p>}
            {p.cv && (
              <a
                className="button primary"
                href={`/api/media/${p.cv}`}
                download
              >
                Download CV <Download size={18} />
              </a>
            )}
          </div>
          {p.photo && (
            <img
              className="about-portrait"
              src={`/api/media/${p.photo}`}
              alt={p.name || "Portfolio owner"}
              width="500"
              height="560"
            />
          )}
        </div>
      </section>
      {p.showSkills && skills.length > 0 && (
        <section className="container section">
          <p className="eyebrow">THE TOOLKIT</p>
          <h2>Skills that connect the dots.</h2>
          <div className="services-grid">
            {categories.map((c) => (
              <div className="skill-group" key={c}>
                <h3>{c}</h3>
                <div className="tags">
                  {skills
                    .filter((i) => (i.data.category || "Skills") === c)
                    .map((s) => (
                      <span key={s.id}>{s.title}</span>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {[
        ["experience", "Experience", p.showExperience],
        ["education", "Education", p.showEducation],
        ["achievement", "Achievements & certifications", p.showAchievements],
      ].map(
        ([kind, label, show]) =>
          show &&
          items.some((i) => i.kind === kind) && (
            <section className="container section" key={kind}>
              <p className="eyebrow">{label.toUpperCase()}</p>
              <div className="timeline">
                {items
                  .filter((i) => i.kind === kind)
                  .map((i) => (
                    <article key={i.id}>
                      <div className="timeline-period">{i.data.period}</div>
                      <div>
                        <h3>{i.title}</h3>
                        <p className="accent-text">{i.data.organization}</p>
                        <p className="preserve">{i.data.summary}</p>
                        {i.data.url && (
                          <a
                            className="inline-link"
                            href={i.data.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View details <ArrowUpRight size={16} />
                          </a>
                        )}
                      </div>
                    </article>
                  ))}
              </div>
            </section>
          ),
      )}
      {p.process && (
        <section className="container section">
          <p className="eyebrow">HOW I WORK</p>
          <p className="lead preserve">{p.process}</p>
        </section>
      )}
      <ContactCTA profile={p} />
    </PublicShell>
  );
}
