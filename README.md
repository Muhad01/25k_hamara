# Algorithmic Courtroom Case Scheduling & Justice Optimization System

Design an intelligent court case scheduling system optimizing judicial resources while maintaining fairness, transparency, and accountability. The system balances judge expertise, case complexity, lawyer availability, public interest, and minimizes justice delivery delays.

## Problem Statement
This project implements "Problem Statement 3: Algorithmic Courtroom Case Scheduling & Justice Optimization System" as provided by Software Society, Military College of Signals, NUST (2026).

## Core Capabilities
- Multi-tenant judiciary architecture across Supreme/High/District courts with jurisdictional boundaries.
- End-to-end case lifecycle management with metadata, documents, parties, and scheduling history.
- Constraint-based scheduling engine with hard and soft constraints plus dynamic rescheduling.
- Judge expertise, workload, and recusal/bias management.
- Interactive calendar heatmap and drag-and-drop scheduling with conflict warnings.
- Conflict visualization with automated resolution suggestions and manual override workflow.
- Public transparency dashboard with delay justifications and escalation triggers.
- Digital signatures, PKI-backed document verification, and tamper-proof artifacts.
- Semantic legal document search with embeddings, NER, and citation networks.
- AI/ML models for duration drift, settlement probability, and judge-case matching.
- Production readiness with security, privacy, audit logs, DR, and uptime monitoring.

## Functional Scope Mapping
Each requirement is addressed as a dedicated module with clear boundaries:
- Tenancy & Jurisdiction
- Case Registry & Lifecycle
- Scheduling Engine
- Judge & Workload Management
- Calendar & Heatmap UI
- Conflict Graph & Resolution Panel
- Transparency & Delay Justification
- Digital Signature & Verification
- Semantic Legal Search
- AI/ML Prediction Services
- Production & Compliance

## Data Sources
- Harvard Caselaw Access Project API
- CourtListener dataset
- Public domain judgments from government portals
- Synthetic case histories for training
- Open legislative databases for acts/sections

## Sample Scenario Target
Metro District Court: 15 judges, 2,000 pending cases, 50 new cases/week, 100+ lawyers, 10 courtrooms, 20-30 hearings/day.

## Non-Goals (Initial Phase)
- Replacing court clerks or legal decision-making.
- Automatic judgment generation.
- Public dissemination of sealed or sensitive documents.

## Deliverables (High-Level)
- Multi-tenant backend with role-based access control.
- Scheduling/optimization engine with explainability.
- Web UI for calendar, conflict, and transparency views.
- ML services with evaluation reports.
- API documentation (OpenAPI).
- Security and compliance checklist.

## Suggested Tech Stack (Editable)
- Backend: Node.js or Python (FastAPI)
- Database: PostgreSQL + PostGIS
- Search: Elasticsearch / OpenSearch
- Graph: Neo4j for conflict/citation networks
- ML: Python (scikit-learn, XGBoost)
- Frontend: React + D3.js for heatmaps/graphs

## Supabase Auth (Implemented)
The UI now uses Supabase email/password authentication for access to the scheduling console.

### Environment
Set these values in `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Optional server-side usage:
- `SUPABASE_SERVICE_ROLE_KEY` (only for trusted server operations)

### Pages
- `app/login/page.tsx` signs users in with Supabase Auth.
- `app/signin/page.tsx` creates accounts via Supabase Auth.
- `app/dashboard/page.tsx` checks for a valid session and redirects to `/login` if missing.

## Next Steps
1. Confirm target stack and hosting.
2. Define domain schema and constraints.
3. Build scheduling MVP with synthetic data.
4. Add explainability and transparency UI.
