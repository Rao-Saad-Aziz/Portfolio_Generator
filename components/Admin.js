"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Code2,
  LayoutDashboard,
  UserRound,
  FolderKanban,
  Layers,
  GraduationCap,
  Award,
  Briefcase,
  Mail,
  ImageIcon,
  Settings2,
  Shield,
  LogOut,
  ExternalLink,
  Plus,
  Trash2,
  Pencil,
  Save,
  ChevronLeft,
  Check,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
const tabs = [
  ["overview", "Overview", LayoutDashboard],
  ["profile", "Profile & setup", UserRound],
  ["project", "Projects", FolderKanban],
  ["service", "Services", Layers],
  ["skill", "Skills", Code2],
  ["experience", "Experience", Briefcase],
  ["education", "Education", GraduationCap],
  ["achievement", "Achievements", Award],
  ["media", "Media & CV", ImageIcon],
  ["inbox", "Messages", Mail],
  ["settings", "Pages & SEO", Settings2],
  ["security", "Security", Shield],
];
const emptyItem = (kind) => ({
  kind,
  title: "",
  published: false,
  featured: false,
  sortOrder: 0,
  data: {
    category: "",
    summary: "",
    problem: "",
    solution: "",
    outcome: "",
    technologies: "",
    organization: "",
    period: "",
    url: "",
    repository: "",
    video: "",
    image: "",
    imageAlt: "",
    screenshots: [],
  },
});
async function api(path, body, method = "POST") {
  const r = await fetch(path, {
    method,
    ...(body instanceof FormData
      ? { body }
      : body
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : {}),
  });
  const d = await r.json();
  if (r.status === 401) {
    // Full navigation clears cached private client state after authentication changes.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin/login");
    throw new Error("Please sign in.");
  }
  if (!r.ok) throw new Error(d.error || "Request failed.");
  return d;
}
function Field({
  label,
  value,
  onChange,
  type = "text",
  area = false,
  required = false,
}) {
  return (
    <label>
      {label}
      {required && " *"}
      {area ? (
        <textarea
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          rows={4}
          required={required}
        />
      ) : (
        <input
          type={type}
          value={value ?? ""}
          onChange={(e) =>
            onChange(
              type === "number" ? Number(e.target.value) : e.target.value,
            )
          }
          required={required}
        />
      )}
    </label>
  );
}
function FileSelect({ label, value, onChange, files, pdf = false }) {
  return (
    <label>
      {label}
      <select value={value || ""} onChange={(e) => onChange(e.target.value)}>
        <option value="">None</option>
        {files
          .filter((f) =>
            pdf ? f.mime === "application/pdf" : f.mime.startsWith("image/"),
          )
          .map((f) => (
            <option key={f.id} value={f.id}>
              {f.filename}
            </option>
          ))}
      </select>
      {value && !pdf && (
        <img
          className="field-image"
          src={`/api/media/${value}`}
          alt="Selected image preview"
          width="160"
          height="100"
        />
      )}
    </label>
  );
}
export default function Admin() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("overview");
  const [edit, setEdit] = useState(null);
  const [profile, setProfile] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [setupStep, setSetupStep] = useState(0);
  async function load(preserveProfile = false) {
    const d = await api("/api/admin/data", null, "GET");
    setData(d);
    if (!preserveProfile) setProfile(d.profile);
  }
  useEffect(() => {
    let active = true;
    api("/api/admin/data", null, "GET")
      .then((d) => {
        if (active) {
          setData(d);
          setProfile(d.profile);
          if (!d.profile.onboarded) setTab("profile");
        }
      })
      .catch((e) => {
        if (active) setNotice({ error: true, text: e.message });
      });
    return () => {
      active = false;
    };
  }, []);
  async function run(fn, text, preserveProfile = false) {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      await load(preserveProfile);
      if (text) setNotice({ text });
      return true;
    } catch (e) {
      setNotice({ error: true, text: e.message });
      return false;
    } finally {
      setBusy(false);
    }
  }
  function navigate(next) {
    if (
      (edit ||
        (profile &&
          JSON.stringify(profile) !== JSON.stringify(data?.profile))) &&
      !window.confirm("Discard unsaved changes?")
    )
      return;
    setTab(next);
    setEdit(null);
    setMessage(null);
    setProfile(data?.profile);
    setNotice(null);
  }
  const setP = (key, value) => setProfile((p) => ({ ...p, [key]: value }));
  async function saveProfile(e, complete = false) {
    e.preventDefault();
    await run(
      () =>
        api("/api/admin/profile", {
          ...profile,
          onboarded: complete || profile.onboarded,
        }),
      "Your portfolio has been updated.",
    );
  }
  async function deleteItem(path, label) {
    if (window.confirm(`Delete ${label}? This cannot be undone.`))
      return run(() => api(path, null, "DELETE"), "Deleted.");
    return false;
  }
  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const f = new FormData();
    f.set("file", file);
    await run(
      () => api("/api/admin/upload", f),
      "File uploaded. Select it in your profile or a project.",
      true,
    );
    e.target.value = "";
  }
  function profileFields(keys) {
    return keys.map(([key, label, area = false, type = "text"]) => (
      <Field
        key={key}
        label={label}
        value={profile[key]}
        onChange={(v) => setP(key, v)}
        area={area}
        type={type}
      />
    ));
  }
  const onboarding = profile && !profile.onboarded;
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/admin" className="wordmark">
          <span className="mark">
            <Code2 size={22} />
          </span>
          <span>
            Portfolio<span className="brand-dot">.</span>
            <small>OWNER STUDIO</small>
          </span>
        </Link>
        <nav aria-label="Admin navigation">
          {tabs.map(([key, label, Icon]) => (
            <button
              key={key}
              className={tab === key ? "active" : ""}
              onClick={() => navigate(key)}
            >
              <Icon size={18} />
              {label}
              {key === "inbox" && data?.inbox.some((m) => !m.isRead) && (
                <span className="count">
                  {data.inbox.filter((m) => !m.isRead).length}
                </span>
              )}
            </button>
          ))}
        </nav>
        <a
          className="view-site"
          href="/"
          target="_blank"
          rel="noopener noreferrer"
        >
          View portfolio <ExternalLink size={16} />
        </a>
        <button
          className="logout"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await api("/api/auth/logout");
              // Full navigation clears cached private client state after authentication changes.
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination
              window.location.assign("/admin/login");
            })
          }
        >
          <LogOut size={17} />
          Sign out
        </button>
      </aside>
      <main className="admin-main">
        <header className="admin-header">
          <div>
            <p className="eyebrow">YOUR PORTFOLIO, YOUR WAY</p>
            <h1>
              {edit
                ? (edit.id ? "Edit" : "New") + " " + edit.kind
                : tabs.find((t) => t[0] === tab)?.[1]}
            </h1>
          </div>
          <span className="owner-avatar">
            {profile?.name ? (
              profile.name
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")
            ) : (
              <UserRound size={20} />
            )}
          </span>
        </header>
        {notice && (
          <div
            className={`notice ${notice.error ? "error" : "success"}`}
            role={notice.error ? "alert" : "status"}
          >
            {notice.text}
          </div>
        )}
        {!data ? (
          <div className="panel">
            <p>
              {notice?.error
                ? "The dashboard could not load."
                : "Loading your workspace…"}
            </p>
            {notice?.error && (
              <button
                onClick={() => run(() => Promise.resolve())}
                className="button secondary"
              >
                Try again
              </button>
            )}
          </div>
        ) : (
          <>
            {tab === "overview" && (
              <>
                <section className="welcome-panel">
                  <div>
                    <p className="eyebrow">MAKE IT YOURS</p>
                    <h2>
                      {profile.name
                        ? `Hello, ${profile.name.split(" ")[0]}.`
                        : "Your next chapter starts here."}
                    </h2>
                    <p>Keep your work, experience, and ideas up to date.</p>
                    <button
                      className="button primary"
                      onClick={() => navigate("project")}
                    >
                      Manage projects <FolderKanban size={17} />
                    </button>
                  </div>
                  <Code2 size={85} strokeWidth={1} />
                </section>
                <div className="stat-grid">
                  {[
                    [
                      "Published projects",
                      data.items.filter(
                        (i) => i.kind === "project" && i.published,
                      ).length,
                    ],
                    [
                      "Draft items",
                      data.items.filter((i) => !i.published).length,
                    ],
                    [
                      "Unread messages",
                      data.inbox.filter((m) => !m.isRead).length,
                    ],
                  ].map(([label, value]) => (
                    <div className="stat" key={label}>
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
                <section className="panel">
                  <h2>A portfolio that grows with you.</h2>
                  <p className="muted">
                    Add a project, tell its story, then publish it when you’re
                    ready. Drafts stay private.
                  </p>
                  <div className="quick-actions">
                    <button onClick={() => navigate("profile")}>
                      Update profile <UserRound size={16} />
                    </button>
                    <button onClick={() => navigate("achievement")}>
                      Add an achievement <Plus size={16} />
                    </button>
                    <button onClick={() => navigate("inbox")}>
                      Read messages <Mail size={16} />
                    </button>
                  </div>
                </section>
              </>
            )}
            {tab === "profile" && (
              <form
                className="panel editor"
                onSubmit={(e) => saveProfile(e, onboarding && setupStep === 2)}
              >
                {onboarding && (
                  <div className="setup-banner">
                    <p className="eyebrow">
                      WELCOME / STEP {setupStep + 1} OF 3
                    </p>
                    <h2>
                      {
                        [
                          "Let’s introduce you.",
                          "Make it easy to connect.",
                          "Add the finishing touches.",
                        ][setupStep]
                      }
                    </h2>
                    <p>Optional fields can be completed later.</p>
                    <div className="setup-progress">
                      {[0, 1, 2].map((s) => (
                        <button
                          type="button"
                          key={s}
                          aria-label={`Setup step ${s + 1}`}
                          aria-current={s === setupStep ? "step" : undefined}
                          onClick={() => setSetupStep(s)}
                          className={s === setupStep ? "active" : ""}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {(!onboarding || setupStep === 0) && (
                  <>
                    <h2>Identity & introduction</h2>
                    <div className="form-grid">
                      {profileFields([
                        ["name", "Full name"],
                        ["headline", "Professional headline"],
                      ])}
                    </div>
                    {profileFields([
                      ["intro", "Short introduction", true],
                      ["bio", "Biography", true],
                      ["process", "Your working process (optional)", true],
                    ])}
                  </>
                )}
                {(!onboarding || setupStep === 1) && (
                  <>
                    <h2>Contact & social links</h2>
                    <div className="form-grid">
                      {profileFields([
                        ["email", "Public email", false, "email"],
                        ["location", "Location"],
                        ["whatsapp", "WhatsApp (international number)"],
                        ["bookingUrl", "Booking URL", false, "url"],
                        ["github", "GitHub URL", false, "url"],
                        ["linkedin", "LinkedIn URL", false, "url"],
                        ["website", "Other website URL", false, "url"],
                      ])}
                    </div>
                  </>
                )}
                {(!onboarding || setupStep === 2) && (
                  <>
                    <h2>Photo, résumé & appearance</h2>
                    <p className="muted">
                      Upload your files below, then select them.
                    </p>
                    <label className="upload-button">
                      Upload image or PDF
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,application/pdf"
                        disabled={busy}
                        onChange={upload}
                      />
                    </label>
                    <div className="form-grid">
                      <FileSelect
                        label="Profile photo"
                        value={profile.photo}
                        onChange={(v) => setP("photo", v)}
                        files={data.files}
                      />
                      <FileSelect
                        label="CV / résumé"
                        value={profile.cv}
                        onChange={(v) => setP("cv", v)}
                        files={data.files}
                        pdf
                      />
                    </div>
                    <label>
                      Accent color
                      <select
                        value={profile.accent}
                        onChange={(e) => setP("accent", e.target.value)}
                      >
                        <option value="teal">Teal</option>
                        <option value="blue">Blue</option>
                        <option value="violet">Violet</option>
                      </select>
                    </label>
                  </>
                )}
                <div className="form-actions">
                  {onboarding && setupStep > 0 && (
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() => setSetupStep((s) => s - 1)}
                    >
                      Back
                    </button>
                  )}
                  {onboarding && setupStep < 2 ? (
                    <>
                      <button
                        type="button"
                        className="button primary"
                        onClick={() => setSetupStep((s) => s + 1)}
                      >
                        Continue
                      </button>
                      <button className="button secondary" disabled={busy}>
                        Save for later
                      </button>
                    </>
                  ) : (
                    <button className="button primary" disabled={busy}>
                      <Save size={17} />
                      {busy
                        ? "Saving…"
                        : onboarding
                          ? "Finish setup"
                          : "Save profile"}
                    </button>
                  )}
                </div>
              </form>
            )}
            {[
              "project",
              "service",
              "skill",
              "experience",
              "education",
              "achievement",
            ].includes(tab) &&
              (edit ? (
                <form
                  className="panel editor"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await run(async () => {
                      await api(
                        `/api/admin/entries${edit.id ? "/" + edit.id : ""}`,
                        edit,
                      );
                      setEdit(null);
                    }, "Content saved.");
                  }}
                >
                  <button
                    className="back-button"
                    type="button"
                    onClick={() => {
                      if (window.confirm("Discard unsaved changes?"))
                        setEdit(null);
                    }}
                  >
                    <ChevronLeft size={18} />
                    Back to list
                  </button>
                  <Field
                    label="Title"
                    value={edit.title}
                    onChange={(v) => setEdit({ ...edit, title: v })}
                    required
                  />
                  <div className="form-grid">
                    <Field
                      label="Category"
                      value={edit.data.category}
                      onChange={(v) =>
                        setEdit({
                          ...edit,
                          data: { ...edit.data, category: v },
                        })
                      }
                    />
                    <Field
                      label="Display order (lower first)"
                      type="number"
                      value={edit.sortOrder}
                      onChange={(v) => setEdit({ ...edit, sortOrder: v })}
                    />
                  </div>
                  {tab !== "skill" && (
                    <Field
                      label="Summary / description"
                      area
                      value={edit.data.summary}
                      onChange={(v) =>
                        setEdit({ ...edit, data: { ...edit.data, summary: v } })
                      }
                    />
                  )}
                  {tab === "project" && (
                    <>
                      {[
                        ["problem", "Problem addressed"],
                        ["solution", "Solution & your contribution"],
                        ["outcome", "Outcomes (only verified results)"],
                      ].map(([key, label]) => (
                        <Field
                          key={key}
                          label={label}
                          area
                          value={edit.data[key]}
                          onChange={(v) =>
                            setEdit({
                              ...edit,
                              data: { ...edit.data, [key]: v },
                            })
                          }
                        />
                      ))}
                      <Field
                        label="Technologies (comma separated)"
                        value={edit.data.technologies}
                        onChange={(v) =>
                          setEdit({
                            ...edit,
                            data: { ...edit.data, technologies: v },
                          })
                        }
                      />
                      <div className="form-grid">
                        <FileSelect
                          label="Cover image"
                          value={edit.data.image}
                          files={data.files}
                          onChange={(v) =>
                            setEdit({
                              ...edit,
                              data: { ...edit.data, image: v },
                            })
                          }
                        />
                        <Field
                          label="Cover image description"
                          value={edit.data.imageAlt}
                          onChange={(v) =>
                            setEdit({
                              ...edit,
                              data: { ...edit.data, imageAlt: v },
                            })
                          }
                        />
                      </div>
                      <label>
                        Additional screenshots (up to 6)
                        <select
                          multiple
                          value={edit.data.screenshots}
                          onChange={(e) =>
                            setEdit({
                              ...edit,
                              data: {
                                ...edit.data,
                                screenshots: [...e.target.selectedOptions]
                                  .map((o) => o.value)
                                  .slice(0, 6),
                              },
                            })
                          }
                        >
                          {data.files
                            .filter((f) => f.mime.startsWith("image/"))
                            .map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.filename}
                              </option>
                            ))}
                        </select>
                        <small>
                          Hold Ctrl on Windows to select or deselect images.
                          Upload files in Media & CV first.
                        </small>
                      </label>
                      <div className="form-grid">
                        {[
                          ["repository", "Repository URL"],
                          ["video", "Video URL"],
                        ].map(([key, label]) => (
                          <Field
                            key={key}
                            label={label}
                            type="url"
                            value={edit.data[key]}
                            onChange={(v) =>
                              setEdit({
                                ...edit,
                                data: { ...edit.data, [key]: v },
                              })
                            }
                          />
                        ))}
                      </div>
                    </>
                  )}
                  {["experience", "education", "achievement"].includes(tab) && (
                    <div className="form-grid">
                      {[
                        ["organization", "Organization / institution"],
                        ["period", "Period / date"],
                      ].map(([key, label]) => (
                        <Field
                          key={key}
                          label={label}
                          value={edit.data[key]}
                          onChange={(v) =>
                            setEdit({
                              ...edit,
                              data: { ...edit.data, [key]: v },
                            })
                          }
                        />
                      ))}
                    </div>
                  )}
                  <Field
                    label={
                      tab === "project"
                        ? "Live demo URL (optional)"
                        : "Related URL (optional)"
                    }
                    type="url"
                    value={edit.data.url}
                    onChange={(v) =>
                      setEdit({ ...edit, data: { ...edit.data, url: v } })
                    }
                  />
                  <div className="check-row">
                    <label>
                      <input
                        type="checkbox"
                        checked={edit.published}
                        onChange={(e) =>
                          setEdit({ ...edit, published: e.target.checked })
                        }
                      />
                      Published publicly
                    </label>
                    {tab === "project" && (
                      <label>
                        <input
                          type="checkbox"
                          checked={edit.featured}
                          onChange={(e) =>
                            setEdit({ ...edit, featured: e.target.checked })
                          }
                        />
                        Featured project
                      </label>
                    )}
                  </div>
                  {edit.demo && (
                    <p className="notice">
                      This is a labeled demo example. Create a new project for
                      your own work.
                    </p>
                  )}
                  <button className="button primary" disabled={busy}>
                    <Save size={17} />
                    {busy ? "Saving…" : "Save item"}
                  </button>
                </form>
              ) : (
                <section className="panel">
                  <div className="panel-heading">
                    <p className="muted">
                      Draft privately. Publish when you’re ready.
                    </p>
                    <button
                      className="button primary"
                      onClick={() => setEdit(emptyItem(tab))}
                    >
                      <Plus size={17} />
                      Add {tab}
                    </button>
                  </div>
                  {data.items.filter((i) => i.kind === tab).length === 0 ? (
                    <div className="empty">
                      <FolderKanban size={32} />
                      <h2>No {tab} items yet.</h2>
                      <p>Add your first item to get started.</p>
                    </div>
                  ) : (
                    <div className="entry-list">
                      {data.items
                        .filter((i) => i.kind === tab)
                        .map((item) => (
                          <article className="entry-row" key={item.id}>
                            <div>
                              <h3>{item.title}</h3>
                              <p>
                                {item.data.category || item.data.organization}
                                <span
                                  className={`badge ${item.published ? "live" : ""}`}
                                >
                                  {item.published ? "Published" : "Draft"}
                                </span>
                                {item.demo && (
                                  <span className="badge">Demo</span>
                                )}
                              </p>
                              <small>Order: {item.sortOrder}</small>
                            </div>
                            <div className="row-actions">
                              <button
                                aria-label={`Move ${item.title} earlier`}
                                onClick={() =>
                                  run(() =>
                                    api(`/api/admin/entries/${item.id}`, {
                                      ...item,
                                      sortOrder: Math.max(
                                        -10000,
                                        item.sortOrder - 1,
                                      ),
                                    }),
                                  )
                                }
                                disabled={busy}
                              >
                                <ArrowUp size={17} />
                              </button>
                              <button
                                aria-label={`Move ${item.title} later`}
                                onClick={() =>
                                  run(() =>
                                    api(`/api/admin/entries/${item.id}`, {
                                      ...item,
                                      sortOrder: Math.min(
                                        10000,
                                        item.sortOrder + 1,
                                      ),
                                    }),
                                  )
                                }
                                disabled={busy}
                              >
                                <ArrowDown size={17} />
                              </button>
                              <button
                                aria-label={`Edit ${item.title}`}
                                onClick={() => setEdit(structuredClone(item))}
                              >
                                <Pencil size={17} />
                              </button>
                              <button
                                aria-label={`Delete ${item.title}`}
                                className="danger"
                                disabled={busy}
                                onClick={() =>
                                  deleteItem(
                                    `/api/admin/entries/${item.id}`,
                                    item.title,
                                  )
                                }
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </article>
                        ))}
                    </div>
                  )}
                </section>
              ))}
            {tab === "media" && (
              <section className="panel">
                <h2>Your media library</h2>
                <p className="muted">
                  PNG, JPEG, WebP, or plain PDF. Maximum 8 MB. Images are
                  optimized automatically.
                </p>
                <label className="upload-button">
                  Upload file
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    disabled={busy}
                    onChange={upload}
                  />
                </label>
                <div className="media-grid">
                  {data.files.map((f) => (
                    <article key={f.id}>
                      {f.mime.startsWith("image/") ? (
                        <img
                          src={`/api/media/${f.id}`}
                          alt={f.filename}
                          width="250"
                          height="170"
                        />
                      ) : (
                        <div className="pdf-icon">PDF</div>
                      )}
                      <h3>{f.filename}</h3>
                      <p>{Math.ceil(f.bytes / 1024)} KB</p>
                      <div className="row-actions">
                        <a
                          className="inline-link"
                          href={`/api/media/${f.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Open <ExternalLink size={15} />
                        </a>
                        <button
                          className="danger"
                          disabled={busy}
                          aria-label={`Delete ${f.filename}`}
                          onClick={() =>
                            deleteItem(`/api/admin/media/${f.id}`, f.filename)
                          }
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
                {!data.files.length && (
                  <p className="empty">No files uploaded yet.</p>
                )}
              </section>
            )}
            {tab === "inbox" && (
              <section className="panel">
                {message ? (
                  <>
                    <button
                      className="back-button"
                      onClick={() => setMessage(null)}
                    >
                      <ChevronLeft size={17} />
                      All messages
                    </button>
                    <h2>{message.subject || "New enquiry"}</h2>
                    <p>
                      From {message.name} ·{" "}
                      <a
                        className="inline-link"
                        href={`mailto:${message.email}`}
                      >
                        {message.email}
                      </a>
                    </p>
                    <p className="muted">
                      {new Date(message.createdAt).toLocaleString()}{" "}
                      {message.service && `· ${message.service}`}
                    </p>
                    <p className="message-body preserve">{message.message}</p>
                    <button
                      className="button secondary"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          await deleteItem(
                            `/api/admin/messages/${message.id}`,
                            "this message",
                          )
                        )
                          setMessage(null);
                      }}
                    >
                      Delete message
                    </button>
                  </>
                ) : (
                  <>
                    <h2>Contact inbox</h2>
                    <p className="muted">
                      Most recent 500 messages. Delete resolved messages to view
                      older ones.
                    </p>
                    {data.inbox.length === 0 ? (
                      <div className="empty">
                        <Mail size={32} />
                        <h3>You’re all caught up.</h3>
                        <p>New enquiries will appear here.</p>
                      </div>
                    ) : (
                      data.inbox.map((m) => (
                        <button
                          className={`inbox-row ${!m.isRead ? "unread" : ""}`}
                          key={m.id}
                          onClick={() =>
                            run(async () => {
                              await api("/api/admin/messages", {
                                id: m.id,
                                isRead: true,
                              });
                              setMessage(m);
                            })
                          }
                        >
                          <div>
                            <strong>{m.name}</strong>
                            <span>{m.subject || "New enquiry"}</span>
                          </div>
                          <small>
                            {new Date(m.createdAt).toLocaleDateString()}
                          </small>
                          {!m.isRead && <span className="badge live">New</span>}
                        </button>
                      ))
                    )}
                  </>
                )}
              </section>
            )}
            {tab === "settings" && (
              <>
                <form className="panel editor" onSubmit={saveProfile}>
                  <h2>Page copy</h2>
                  {profileFields([
                    ["heroLabel", "Hero eyebrow"],
                    ["projectsHeading", "Projects heading"],
                    ["servicesHeading", "Services heading"],
                    ["aboutHeading", "About page heading"],
                    ["contactHeading", "Contact heading"],
                    ["contactIntro", "Contact introduction", true],
                    ["primaryLabel", "View projects button"],
                    ["secondaryLabel", "Contact button"],
                    ["footer", "Footer text"],
                  ])}
                  <h2>Section visibility</h2>
                  <div className="check-row">
                    {[
                      ["showServices", "Services"],
                      ["showSkills", "Skills"],
                      ["showExperience", "Experience"],
                      ["showEducation", "Education"],
                      ["showAchievements", "Achievements"],
                    ].map(([key, label]) => (
                      <label key={key}>
                        <input
                          type="checkbox"
                          checked={profile[key]}
                          onChange={(e) => setP(key, e.target.checked)}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  <h2>Search & sharing</h2>
                  {["Home", "About", "Contact"].map((page) => (
                    <div className="form-grid" key={page}>
                      {profileFields([
                        [`seo${page}Title`, `${page} SEO title`],
                        [`seo${page}Description`, `${page} description`, true],
                      ])}
                    </div>
                  ))}
                  <button className="button primary" disabled={busy}>
                    <Save size={17} />
                    {busy ? "Saving…" : "Save settings"}
                  </button>
                </form>
                <section className="panel">
                  <h2>Remove demo content</h2>
                  <p className="muted">
                    Only labeled demo entries will be deleted. Your own entries
                    are preserved.
                  </p>
                  <button
                    className="button secondary danger"
                    disabled={busy}
                    onClick={() =>
                      deleteItem("/api/admin/demo", "all demo entries")
                    }
                  >
                    Remove demo entries
                  </button>
                </section>
              </>
            )}
            {tab === "security" && (
              <form
                className="panel editor"
                onSubmit={(e) => {
                  e.preventDefault();
                  const values = Object.fromEntries(
                    new FormData(e.currentTarget),
                  );
                  if (values.newPassword !== values.confirmPassword) {
                    setNotice({
                      error: true,
                      text: "New passwords do not match.",
                    });
                    return;
                  }
                  run(async () => {
                    await api("/api/auth/password", values);
                    // Full navigation clears cached private client state after authentication changes.
                    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                    window.location.assign("/admin/login");
                  });
                }}
              >
                <h2>Change password</h2>
                <p className="muted">
                  Use 12–72 characters. Changing your password signs out every
                  session.
                </p>
                <label>
                  Current password
                  <input
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </label>
                <label>
                  New password
                  <input
                    name="newPassword"
                    type="password"
                    minLength={12}
                    maxLength={72}
                    autoComplete="new-password"
                    required
                  />
                </label>
                <label>
                  Confirm new password
                  <input
                    name="confirmPassword"
                    type="password"
                    minLength={12}
                    maxLength={72}
                    autoComplete="new-password"
                    required
                  />
                </label>
                <button className="button primary" disabled={busy}>
                  <Check size={17} />
                  Update password
                </button>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  );
}
