## 1) Roles & Access (RBAC)

**Roles (DB enum `user_role`)**
- `admin`
- `judge`
- `chief_justice`
- `presiding_judge`
- `scheduler`
- `clerk`
- `lawyer`
- `public`

**Where implemented**
- **DB**: `supabase_schema.sql` → `user_role` enum, RLS policies.
- **UI**: `/dashboard/roles` → `app/dashboard/roles/page.tsx`
- **Sidebar** shows current user name/email/role:  
  `components/dashboard-sidebar.tsx`

---

## 2) Supabase Schema Overview

**Core tables (multi-tenant & case management)**
- `courts` (supreme / high / district)
- `jurisdictions` (division + territory per court)
- `cases` (court_id, jurisdiction_id, priority, complexity, status)
- `hearings` (schedule entries)
- `case_lawyers` (link table)
- `documents`
- `case_transfers` (cross-court movement)
- `case_appeals` (appellate tracking)

**Digital signature / integrity**
- `document_signatures`
- `document_versions` (hash chain)
- `users.signing_public_key`, `users.signing_key_alg`

**Where implemented**
`supabase_schema.sql`

---

## 3) Multi‑Tenant Judicial System Architecture (9 Points)

**Implemented**
- Multi-level courts: Supreme/High/District via `courts.type`.
- Jurisdictions with territorial boundaries: `jurisdictions`.
- Cross-court transfers & appeals: `case_transfers`, `case_appeals`.
- Role-based access for judiciary, admins, lawyers, public.

**Where to show**
- DB: `supabase_schema.sql`
- UI: `/dashboard/cases/[id]` → Jurisdiction / Transfers / Appeals  
  File: `app/dashboard/cases/[id]/page.tsx`

---

## 4) Comprehensive Case Management (11 Points)

**Implemented**
- Case metadata, complexity, priority, filing date.
- Connected cases, parties, lawyers.
- Case lifecycle view in case details.
- Document upload + listing.

**Where to show**
- Case registry: `/dashboard/cases`  
  File: `app/dashboard/cases/page.tsx`
- Case detail: `/dashboard/cases/[id]`  
  File: `app/dashboard/cases/[id]/page.tsx`

---

## 5) Intelligent Constraint‑Based Scheduling Engine (18 Points)

**Implemented (MVP)**
- Hard constraints: judge recusal/leave, courtroom availability, lawyer conflicts, 7‑day advance, 6‑hour cap.
- Explainability output for scheduling decisions.

**Where to show**
- Scheduler UI: `/dashboard/schedule`  
  File: `app/dashboard/schedule/page.tsx`
- Engine logic: `app/api/schedule/run/route.ts`

**Note**: Soft constraints and witness availability are partially implemented.

---

## 6) Judge Expertise & Workload (10 Points)

**Implemented**
- Judge profiles + specialization.
- Judge metrics (workload, disposal rate).
- Judge-case matching (ranked list).

**Where to show**
- `/dashboard/judges`  
  File: `app/dashboard/judges/page.tsx`
- Case detail ranker: `/dashboard/cases/[id]`  
  File: `app/dashboard/cases/[id]/page.tsx`

---

## 7) Interactive Court Calendar Heatmap (10 Points)

**Implemented**
- Month heatmap (green/yellow/red/purple).
- Week time-slot grid.
- Day view grouped by courtroom.
- Drag/drop rescheduling with conflict warnings.
- Filters: case type / judge / lawyer / urgency.
- Next 7 days view.

**Where to show**
- `/dashboard/schedule`  
  File: `app/dashboard/schedule/page.tsx`

---

## 8) Conflict Visualization & Resolution (10 Points)

**Partial**
- Conflict graph UI exists.
- Automated resolution suggestions are mock.

**Where to show**
- `/dashboard/conflicts`  
  File: `app/dashboard/conflicts/page.tsx`

---

## 9) Delay Justification & Transparency (7 Points)

**Implemented**
- Public case search with queue position, hearing date, confidence band, delay reasons.
- Dashboard transparency panel with delay explanations per case.
- Priority request form (public).

**Where to show**
- Public: `/search`  
  File: `app/search/page.tsx`
- Admin transparency: `/dashboard/transparency`  
  File: `app/dashboard/transparency/page.tsx`

---

## 10) Digital Signature & Document Verification (Required)

**Implemented (MVP)**
- Web Crypto signing + verification (RSA‑PSS).
- Public keys stored in user profile.
- Document signature records + hash‑chain versions.
- Sign / Verify / Unsign UI.

**Where to show**
- Documents tab: `/dashboard/cases/[id]`  
  File: `app/dashboard/cases/[id]/page.tsx`
- Crypto logic: `lib/signature-service.ts`
- Tables: `document_signatures`, `document_versions`

**Note**: PDF signature embedding is not full yet.

---

## 11) Semantic Legal Search (Required)

**Partial**
- Semantic search UI exists and uses embeddings.
- Not yet implemented: TensorFlow.js USE, NER, citation graph, snippet highlighting.

**Where to show**
- `/search` → Semantic Search mode  
  File: `app/search/page.tsx`
- Backend: `app/api/rag/search/route.ts`

---

## 12) AI/ML Integration (20 Points)

**Implemented (MVP)**
- Hearing duration + number of hearings prediction.
- Judge-case matching optimization.

**Where to show**
- `/dashboard/cases/[id]`  
  File: `app/dashboard/cases/[id]/page.tsx`
- ML API: `app/api/ml/predict/route.ts`
- Training script: `scripts/train_models.py`

---

## 13) Deployment & Production (5 Points)

**Partial**
- Setup docs: `SUPABASE_SETUP.md`, `README.md`
- No full production infra pipeline in repo.

---

## 14) Quick Demo Script (for judge)

1. **Dashboard → Schedule**  
   Show heatmap, week/day slots, drag/drop, scheduler run, conflicts, explainability.

2. **Dashboard → Case Details**  
   Show lifecycle, hearings, documents, judge ranking, ML predictions.

3. **Documents → Sign/Verify**  
   Demonstrate signing + verification + hash versioning.

4. **Public Search**  
   Show queue position, projected hearing, delay reasons, priority request.

5. **Transparency Dashboard**  
   Show delay explanations for open cases.

