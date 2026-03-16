# MorphBoard — Auth + Multi-Tenant Design

**Date:** 2026-03-15
**Status:** Approved
**Stack:** Supabase Auth + Postgres RLS

---

## 1. Context

MorphBoard is a visual discovery SaaS used by Morph (morphia.com.br) with accounting-sector clients. Currently there is no auth — the `boards` table is fully open. This spec covers adding authentication and multi-tenancy so each client organization (workspace) has isolated data.

---

## 2. Tenant Model

- **Tenant unit = Workspace** (one per client company).
- Workspaces are **provisioned by Morph** — no self-service signup. Morph creates the workspace and sends invite links.
- Users belong to exactly **one workspace** (for now).

---

## 3. Auth

- **Provider:** Supabase Auth (already integrated).
- **Method:** Email + password only.
- **Invite flow:**
  1. Morph creates workspace + generates invitation row (email, role, token, 7-day expiry).
  2. Morph sends invite URL: `https://app.morphboard.com/accept-invite?token=<token>`.
  3. User lands on `/accept-invite` page → fills name + password → account created → automatically joined to workspace with specified role.
  4. Subsequent logins go to `/login` → redirected to their workspace canvas.

---

## 4. Roles

| Role | Boards | Members | Workspace settings |
|------|--------|---------|--------------------|
| `admin` | Full CRUD | Invite/remove | Edit name |
| `editor` | Full CRUD | View list only | Read only |
| `viewer` | Read only | View list only | Read only |

---

## 5. Database Schema

### New tables

```sql
workspaces (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  created_at  timestamptz DEFAULT now()
)

workspace_members (
  workspace_id  uuid REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id       uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  role          text CHECK (role IN ('admin','editor','viewer')),
  PRIMARY KEY (workspace_id, user_id)
)

invitations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  uuid REFERENCES workspaces(id) ON DELETE CASCADE,
  email         text NOT NULL,
  role          text CHECK (role IN ('admin','editor','viewer')),
  token         text UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  accepted_at   timestamptz,
  expires_at    timestamptz DEFAULT now() + interval '7 days',
  created_at    timestamptz DEFAULT now()
)

board_public_links (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id  uuid REFERENCES boards(id) ON DELETE CASCADE,
  token     text UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  created_at timestamptz DEFAULT now()
)
```

### Migrations to existing tables

```sql
ALTER TABLE boards ADD COLUMN workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE;
ALTER TABLE boards ADD COLUMN created_by uuid REFERENCES auth.users(id);
```

---

## 6. Row-Level Security Policies

### `boards`
- **SELECT:** user is member of `boards.workspace_id` (any role) OR board has a valid `board_public_links` token matching current request context.
- **INSERT:** user is member with role `admin` or `editor`.
- **UPDATE:** user is member with role `admin` or `editor`.
- **DELETE:** user is member with role `admin` or `editor`.

### `workspace_members`
- **SELECT:** user is member of same workspace.
- **INSERT/DELETE:** user has role `admin` in that workspace.

### `workspaces`
- **SELECT:** user is member.
- **UPDATE:** user has role `admin`.

### `invitations`
- **SELECT:** open by token (for accept-invite page, unauthenticated). Admin can list workspace invitations.
- **INSERT:** admin only.
- **UPDATE:** open by matching token (to mark `accepted_at`).

### `board_public_links`
- **SELECT:** open (anyone with token).
- **INSERT/DELETE:** admin or editor of the board's workspace.

---

## 7. Frontend Architecture

### New routes

| Route | Component | Auth required |
|-------|-----------|---------------|
| `/login` | `LoginPage` | No |
| `/accept-invite` | `AcceptInvitePage` | No |
| `/share/:token` | `PublicBoardView` | No |
| `/` | `App` (canvas) | Yes — redirect to `/login` if not authenticated |

### New components

```
src/
  pages/
    LoginPage.tsx          # Email + password form
    AcceptInvitePage.tsx   # Invite token → create account form
    PublicBoardView.tsx    # Read-only canvas for shared link
  context/
    AuthContext.tsx        # Supabase session, user, workspace, role
  components/
    ProtectedRoute.tsx     # Wraps routes requiring auth
```

### AuthContext shape

```ts
type AuthContextValue = {
  user: User | null
  workspace: Workspace | null
  role: 'admin' | 'editor' | 'viewer' | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  loading: boolean
}
```

### Role-gating in UI

- Viewers: canvas in read-only mode (no Dock, no editing, no keyboard shortcuts that mutate).
- Editors/Admins: full canvas.
- Admins only: "Members" tab in workspace settings, "Generate invite link" button.

### Public board view (`/share/:token`)

- Loads board by `board_public_links.token` using a Supabase RPC or direct query (RLS allows it).
- Full canvas in read-only mode, no header actions, no auth required.
- Shows a "Sign in to edit" banner if the viewer is not authenticated.

---

## 8. App.tsx Refactor (prerequisite)

The refactor must happen **before** auth is wired in, to give auth context a clean home. Target structure:

```
src/
  components/
    Header/
      Header.tsx
      BoardDropdown.tsx
      ShareDropdown.tsx
      SaveBadge.tsx
    canvas/
      FlowCanvas.tsx
      CanvasUI.tsx
      useCanvasShortcuts.ts
      useUndoRedo.ts
    modals/
      TemplatePicker.tsx
      BoardSettingsModal.tsx
      QuickConnectMenu.tsx
  context/
    AuthContext.tsx        # Added by auth work
  pages/
    LoginPage.tsx          # Added by auth work
    AcceptInvitePage.tsx   # Added by auth work
    PublicBoardView.tsx    # Added by auth work
  lib/
    supabase.ts            # Add auth helpers
    types.ts               # Shared types (SaveStatus, etc.)
```

---

## 9. Migration Strategy

1. Apply schema migrations (new tables + alter boards).
2. Create one initial workspace for Morph internal use.
3. Migrate existing boards: assign to that workspace, set `created_by` to Morph admin user.
4. Enable RLS policies.
5. Deploy frontend with auth.

---

## 10. Out of Scope (v1)

- Multiple workspace membership per user.
- Workspace-level billing / plan tiers.
- Real-time multiplayer (collaborative editing).
- SSO / SAML.
- Audit log.
- Admin panel UI (Morph uses Supabase Dashboard for workspace provisioning for now).
