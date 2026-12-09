# Campus Connect Database Schema Documentation

Generated deterministically from the Mongoose 8 schema definitions in `server/src/models/` without connecting to MongoDB.

## Regenerating Outputs
```bash
npm run docs:schema
```

## Generated Files
- `data-dictionary.md` — Field-level dictionary, constraints, indexes, TTLs, and business rules for all 23 active collections.
- `relationships.md` — Explicit, implicit, polymorphic, and cross-database logical relationships.
- `schema-summary.md` — Summary table with collection counts and figure cross-references.
- `er-chen/*.svg|png` — Standard Chen-notation ER diagrams (Figures 1–10).
- `schema-diagrams/*.svg|png` — Relational-style Schema diagrams (Figures 11–20).
- `Campus_Connect_ER_Chen_Diagrams.pdf` — Combined A4 landscape Chen ER PDF with bookmarks.
- `Campus_Connect_Schema_Diagrams.pdf` — Combined A4 landscape Schema PDF with bookmarks.

