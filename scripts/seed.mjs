import { db, pool } from "../lib/db.mjs";
import { entries, settings } from "../lib/schema.mjs";
import { defaults, entrySchema } from "../lib/validation.mjs";
const projects = [
  [
    "Knowledge assistant",
    "AI Applications",
    "A sample retrieval workflow for finding answers in a document collection.",
    "Python, RAG, Vector search",
  ],
  [
    "Operations, on autopilot",
    "Workflow Automation",
    "A sample workflow that connects a form, a CRM, and a notification service.",
    "n8n, REST APIs, Webhooks",
  ],
  [
    "From data to decisions",
    "Data Solutions",
    "A sample reporting pipeline that turns incoming records into a clear summary.",
    "Python, SQL, Reporting",
  ],
];
try {
  await db()
    .insert(settings)
    .values({ id: 1, data: defaults })
    .onDuplicateKeyUpdate({ set: { id: 1 } });
  for (const [
    index,
    [title, category, summary, technologies],
  ] of projects.entries()) {
    const value = entrySchema.parse({
      kind: "project",
      title,
      published: false,
      featured: index === 0,
      sortOrder: index,
      data: {
        category,
        summary,
        technologies,
        problem:
          "Replace this example with the problem your project addressed.",
        solution: "Describe your implementation and personal contribution.",
      },
    });
    await db()
      .insert(entries)
      .values({
        id: `00000000-0000-4000-8000-00000000000${index + 1}`,
        ...value,
        demo: true,
      })
      .onDuplicateKeyUpdate({
        set: { id: `00000000-0000-4000-8000-00000000000${index + 1}` },
      });
  }
  console.log(
    "Three draft examples added. Existing content was preserved. Review them in admin before publishing.",
  );
} finally {
  await pool().end();
}
