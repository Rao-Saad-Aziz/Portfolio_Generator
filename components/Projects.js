"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  Workflow,
  Database,
  Braces,
  ChevronDown,
} from "lucide-react";
const icons = [Workflow, Database, Braces];
export default function Projects({ items }) {
  const [filter, setFilter] = useState("All");
  const categories = [
    ...new Set(items.map((i) => i.data.category).filter(Boolean)),
  ];
  const visible =
    filter === "All" ? items : items.filter((i) => i.data.category === filter);
  return (
    <>
      {items.length >= 4 && categories.length > 1 && (
        <div className="filter-row" role="group" aria-label="Filter projects">
          {["All", ...categories].map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              aria-pressed={c === filter}
              className={c === filter ? "selected" : ""}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      {items.length === 0 ? (
        <div className="empty public-empty">
          <Braces size={32} />
          <h3>Projects are coming soon.</h3>
          <p>Selected work will appear here as it is published.</p>
        </div>
      ) : (
        <div className="project-grid">
          {visible.map((item, index) => {
            const Icon = icons[index % icons.length];
            return (
              <article
                key={item.id}
                className={`project-card ${item.featured ? "featured" : ""}`}
              >
                <div className="project-visual">
                  {item.data.image ? (
                    <img
                      src={`/api/media/${item.data.image}`}
                      alt={item.data.imageAlt || item.title}
                      width="900"
                      height="540"
                      loading="lazy"
                    />
                  ) : (
                    <div className="project-fallback">
                      <Icon size={48} strokeWidth={1} />
                      <span>{item.data.category || "PROJECT"}</span>
                    </div>
                  )}
                  {item.demo && (
                    <span className="demo-badge">Demo example</span>
                  )}
                  {item.featured && (
                    <span className="feature-label">Featured</span>
                  )}
                </div>
                <div className="project-body">
                  <div className="project-index">
                    <span>{item.data.category || "Selected work"}</span>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.data.summary}</p>
                  <div className="tags">
                    {item.data.technologies
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean)
                      .map((t) => (
                        <span key={t}>{t}</span>
                      ))}
                  </div>
                  <details>
                    <summary>
                      Explore project <ChevronDown size={17} />
                    </summary>
                    <div className="case-study">
                      {[
                        ["The challenge", item.data.problem],
                        ["The approach", item.data.solution],
                        ["The outcome", item.data.outcome],
                      ].map(
                        ([label, value]) =>
                          value && (
                            <div key={label}>
                              <h4>{label}</h4>
                              <p className="preserve">{value}</p>
                            </div>
                          ),
                      )}
                      {item.data.screenshots?.map((id) => (
                        <img
                          key={id}
                          src={`/api/media/${id}`}
                          alt={`${item.title} screenshot`}
                          width="900"
                          height="540"
                          loading="lazy"
                        />
                      ))}
                      <div className="link-row">
                        {[
                          ["Live demo", item.data.url],
                          ["Source code", item.data.repository],
                          ["Watch video", item.data.video],
                        ].map(
                          ([label, url]) =>
                            url && (
                              <a
                                key={label}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {label}
                                <ArrowUpRight size={15} />
                              </a>
                            ),
                        )}
                      </div>
                    </div>
                  </details>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
