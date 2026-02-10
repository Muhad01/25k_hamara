# Implementation Plan: Algorithmic Courtroom Case Scheduling & Justice Optimization System

## 1. Project Overview
This project aims to build an intelligent court case scheduling system that optimizes judicial resources, balances workloads, and minimizes case delays. The system features a multi-tenant architecture, constraint-based scheduling, and AI-driven insights.

**Tech Stack:**
- **Frontend/Framework:** Next.js 16 (App Router), React 19
- **Styling:** Tailwind CSS 4, Framer Motion
- **Database/Auth:** Supabase (PostgreSQL)
- **Visualization:** Recharts, potentially D3.js or react-big-calendar (if needed for complex views)
- **AI/ML:** Google Generative AI (Gemini), Groq SDK
- **Forms:** React Hook Form, Zod

---

## 2. Phase 1: Foundation & Architecture (Current Status: In Progress)
- [x] **Project Setup**: Next.js 16 initialized with Tailwind CSS.
- [x] **Authentication**: Login and Sign-up pages implemented using Supabase Auth.
- [ ] **Global Layout**: Establish a dashboard shell with Sidebar, Header, and Navigation (currently partial).
- [ ] **Supabase Configuration**: Finalize environment variables and client/server utilities.

---

## 3. Phase 2: Database Schema & Data Modeling
We need to design a robust PostgreSQL schema in Supabase to support the complex relationships.

### Core Tables
1.  **`users`**: Judges, Lawyers, Clerks, Admins (linked to `auth.users`).
    *   *Fields*: `id`, `role`, `specialization`, `assigned_court_id`.
2.  **`courts`**: Multi-tenant entities (Supreme, High, District).
    *   *Fields*: `id`, `name`, `jurisdiction`, `location`.
3.  **`cases`**: The central entity.
    *   *Fields*: `id`, `case_number`, `title`, `type`, `complexity_score`, `filing_date`, `status` (Open, Closed, Pending).
4.  **`hearings`**: Scheduled events for cases.
    *   *Fields*: `id`, `case_id`, `judge_id`, `courtroom_id`, `start_time`, `end_time`, `outcome`.
5.  **`documents`**: Legal artifacts.
    *   *Fields*: `id`, `case_id`, `url`, `type`, `embedding_vector` (for semantic search).
6.  **`constraints`**: Rules for scheduling.
    *   *Fields*: `id`, `entity_id` (Judge/Lawyer), `type` (Unavailable, Recusal), `dates`.

**Action Items:**
- Create SQL migration scripts for these tables.
- Set up Row Level Security (RLS) policies to ensure data privacy between different courts/tenants.

---

## 4. Phase 3: The Scheduling Engine ("The Brain")
This is the core differentiator. We need a logic layer that suggests optimal slots.

### Features
1.  **Constraint Checking**:
    *   *Hard Constraints*: Judge availability, Courtroom availability, Lawyer conflict checks.
    *   *Soft Constraints*: Case type matching Judge expertise, balancing workload.
2.  **Algorithm Implementation**:
    *   Develop a `scheduler` service (TypeScript function or Edge Function).
    *   Input: Unscheduled cases list, Date range.
    *   Output: Proposed slots.
3.  **Conflict Detection**:
    *   Real-time check when a user manually drags a case to a slot.

**Action Items:**
- Implement `findOptimalSlot(case, constraints)` function.
- Create a "Rescheduling Queue" for cancelled hearings.

---

## 5. Phase 4: UI/UX Components
Develop the visual interface for the users.

### 1. Dashboard (`/app/dashboard`)
- **Overview Cards**: Total Pending Cases, Clearance Rate, Today's Schedule.
- **Urgency Alerts**: Cases approaching statute of limitations.

### 2. Calendar View (`/app/schedule`)
- Interactive Weekly/Monthly calendar.
- **Drag-and-Drop**: Library like `dnd-kit` or bespoke implementation to move hearings.
- **Heatmap**: Visual indicator of busy days/courtrooms (using Recharts).

### 3. Case Management (`/app/cases`)
- List view with filters (Judge, Status, Priority).
- Detailed Case View: history, linked documents, parties involved.

### 4. Conflict Resolution Panel
- A dedicated view showing overlapping schedules.
- "Resolve" buttons with AI-suggested alternatives.

---

## 6. Phase 5: AI & Intelligence Layer
Leverage the installed AI SDKs (`@google/generative-ai`, `groq-sdk`).

### 1. Document Analysis
- **Auto-Tagging**: When a PDF is uploaded, use Gemini to extract:
    - Case Type
    - Complexity Score (1-10)
    - Key Entities (People, Companies)
- **Summary Generation**: One-paragraph summary of long judgments.

### 2. Prediction Models
- **Duration Prediction**: Estimate how long a hearing will take based on `case_type` and historical data.
- **Settlement Probability**: Analyze case text to predict likelihood of settlement.

**Action Items:**
- Create `lib/ai-service.ts` to wrap API calls.
- Implement file upload handler that triggers analysis.

---

## 7. Phase 6: Transparency & Security
- **Public Portal**: A simplified, read-only view for the public to track case status without seeing sensitive details.
- **Audit Logs**: Track every schedule change (Who moved the case? Why?).
- **Digital Signatures**: Placeholder for PKI integration for judgment signing.

---

## 8. Immediate Next Steps (Task List)
1.  **Database**: Execute the initial Schema SQL in Supabase.
2.  **Dashboard Shell**: Create the main layout with navigation.
3.  **Case CRUD**: Build the "Add New Case" form with React Hook Form.
4.  **AI Test**: Connect the Case form to the AI service to auto-fill complexity.
