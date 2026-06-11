# Phase 3 Customer Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build customer list, create, edit, discount-set management, and soft-delete for Phase 3.

**Architecture:** Server Components fetch customer data with the existing Supabase server client. Client Components handle spacious forms and dynamic LM/BR discount rows, then call Server Actions that validate with Zod before writing to Supabase.

**Tech Stack:** Next.js 14 App Router, TypeScript strict mode, Tailwind CSS, Supabase, Zod, React Hook Form, Vitest, Lucide React.

---

### Task 1: Validation And Types

**Files:**
- Create: `types/customer.ts`
- Create: `lib/validations/customer.ts`
- Test: `lib/validations/customer.test.ts`
- Modify: `package.json`

- [ ] Write tests proving customer input trims names, accepts formatted Rupiah thresholds, preserves LM/BR discount order, and rejects invalid discounts.
- [ ] Run `npx vitest run lib/validations/customer.test.ts` and confirm it fails because the validation module is missing.
- [ ] Implement the Zod schema and normalization helpers.
- [ ] Add `npm run test` script.
- [ ] Run the test again and confirm it passes.

### Task 2: Shared UI

**Files:**
- Create: `components/ui/button.tsx`
- Create: `components/ui/confirm-submit-button.tsx`
- Create: `components/ui/currency-input.tsx`
- Create: `lib/format.ts`
- Create: `lib/constants.ts`

- [ ] Build large, high-contrast reusable controls for Phase 3 forms and destructive confirmations.
- [ ] Keep controls focused and typed without `any`.

### Task 3: Customer Server Actions

**Files:**
- Create: `app/(protected)/customers/actions.ts`

- [ ] Implement `createCustomer`, `updateCustomer`, and `softDeleteCustomer`.
- [ ] Validate all action inputs server-side with Zod.
- [ ] Replace LM/BR discount steps on create/update with ordered rows.
- [ ] Revalidate `/customers` and edit routes after mutations.

### Task 4: Customer Pages

**Files:**
- Create: `app/(protected)/customers/page.tsx`
- Create: `app/(protected)/customers/new/page.tsx`
- Create: `app/(protected)/customers/[id]/edit/page.tsx`
- Create: `app/(protected)/customers/loading.tsx`
- Create: `app/(protected)/customers/error.tsx`
- Create: `components/features/customers/customer-form.tsx`
- Modify: `components/app-shell.tsx`

- [ ] Build searchable customer list showing active customers only.
- [ ] Build create/edit form with bonus threshold, LM discounts, and BR discounts.
- [ ] Add soft-delete confirmation.
- [ ] Add navigation to Customers in the app shell.

### Task 5: Verification

- [ ] Run `npm run test`.
- [ ] Run `npm run lint`.
- [ ] Run `npm run build`.
- [ ] Summarize files changed, Supabase instructions, and AC-2 coverage.
