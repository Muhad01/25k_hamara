# Comprehensive Implementation Plan: Algorithmic Courtroom Case Scheduling System

## 1. Executive Summary & Progress Report
**Goal:** Build an intelligent court case scheduling system that optimizes judicial resources, ensures fairness, and provides transparency.

### Completed Modules (Phase 1 & 2) ✅
- **Project Structure**: Next.js 16 + Tailwind CSS 4 initialized.
- **Authentication & RBAC**: 
  - Login/Signup with robust role selection (Admin, Judge, Lawyer, Clerk, Public).
  - Secure Database Trigger (`handle_new_user`) to sync Auth with Public User profiles.
  - Role-specific Dashboard Views (`AdminDashboard`, `JudgeDashboard`, etc.).
- **Database Schema**: 
  - Complete PostgreSQL schema with tables: `courts`, `users`, `cases`, `hearings`, `documents`, `schedule_constraints`.
  - Row Level Security (RLS) policies implemented and recursion issues resolved.
  - `vector` extension enabled for future AI features.

---

## 2. Updated Roadmap & Next Steps

### Phase 3: Case Management System (The Data Layer)
**Objective:** Allow Clerks and Admins to digitize the court docket.
- [ ] **Case Registry Page (`/dashboard/cases`)**: 
  - Data Grid with filters (Status, Judge, Type).
  - "Add New Case" Button.
- [ ] **New Case Form (`/dashboard/cases/new`)**:
  - Multi-step form: Basic Details -> Parties -> Documents.
  - **AI Integration**: Auto-fill "Complexity Score" and "Summary" from case description using Gemini.
- [ ] **Case Detail View (`/dashboard/cases/[id]`)**:
  - Timeline of hearings.
  - document list with upload capability.

### Phase 4: The Scheduling Engine (The Brain) 🧠
**Objective:** The core differentiator. Algorithm to find optimal slots.
- [ ] **Availability Calendar**:
  - Visual calendar for Judges and Courtrooms.
  - Fetch `schedule_constraints` and `hearings`.
- [ ] **Scheduling Algorithm (`findOptimalSlot`)**:
  - Input: Case details, Date Range.
  - Logic: 
    1. Filter out dates where Judge/Lawyer is booked.
    2. Filter out dates where Courtroom is full.
    3. Score remaining slots based on "Soft Constraints" (e.g., batching similar cases).
  - Output: List of Recommended Slots.
- [ ] **Manual Override & Drag-and-Drop**:
  - Allow Clerks to drag a hearing to a slot, checking conflicts in real-time.

### Phase 5: AI & Machine Learning Integration 🤖
**Objective:** Add intelligence to the raw data.
- [ ] **Smart Document Analysis**:
  - When a PDF is uploaded, use Gemini to extract: *Petitioner*, *Respondent*, *Statute References*.
- [ ] **Prediction Models**:
  - Predict `hearing_duration` based on case type and complexity.
- [ ] **Judge-Case Matching**:
  - Suggest the best judge for a new case based on `specialization` vs `case_type`.

### Phase 6: Transparency & Public Portal 🌐
**Objective:** Build trust with the public.
- [ ] **Public Case Search (`/search`)**:
  - Captcha-protected search by Case Number.
  - Restricted view (no sensitive documents).
- [ ] **Live Cause List (`/cause-list`)**:
  - Real-time display of today's hearings for lobby screens.

---

## 3. Detailed Step-by-Step Execution Plan

### Step 1: Component Library & Design System (Immediate)
- Create reusable UI components: `DataTable`, `Badge`, `StatusIndicator`, `Modal`.
- Ensure "Premium" aesthetic with glassmorphism and smooth animations (Framer Motion).

### Step 2: Case Management Features
1.  **Server Actions**: Create `createCase`, `getCases`, `getCaseById` in `lib/actions/case.ts`.
2.  **UI Construction**: Build the Registry Page and New Case Form.
3.  **Validation**: Use Zod schemas for strict data integrity.

### Step 3: Scheduling Logic Implementation
1.  **Data Fetching**: Efficiently fetch all constraints for a given month.
2.  **Algorithm**: Write the `findOptimalSlot` function in TypeScript.
3.  **UI**: Build the Calendar View (Heatmap) using `react-big-calendar` or custom grid.

### Step 4: AI Polish
1.  **Edge Functions**: Set up Supabase Edge Functions for long-running AI tasks.
2.  **Integration**: successful document upload -> triggers AI analysis -> updates DB.

## 4. Technical Constraints & Rules
- **RLS**: Always test new queries against RLS policies.
- **Type Safety**: strict TypeScript for all database entities.
- **Performance**: Use specific Supabase `.select()` columns, avoid `select *`.

## 5. Mock Data Strategy
- Users are created.
- Next, we need to populate `cases` and `hearings` via the UI to test the "Real" workflow.
