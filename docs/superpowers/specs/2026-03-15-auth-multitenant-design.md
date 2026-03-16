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

### 3.1 Invite flow — new user

1. Morph creates a `workspaces` row and an `invitations` row (email, role, token, 7-day expiry) via Supabase Dashboard.
2. Morph sends invite URL: `https://app.morphboard.com/accept-invite?token=<token>`.
3. User lands on `/accept-invite` → frontend detects it's a new user (email not in `auth.users`) → shows "Create account" form (name + password).
4. Frontend calls `supabase.auth.signUp({ email, password })`.
5. After signup confirmed, frontend calls `complete_invitation(token)` SECURITY DEFINER function which:
   - Validates token exists, is not expired (`expires_at > now()`), is not already accepted.
   - Verifies `auth.uid()` email matches `invitations.email`.
   - Creates `workspace_members` row with the invitation's role.
   - Sets `invitations.accepted_at = now()`.
   - Returns `{ workspace_id, role }`.
6. Redirect to `/`.

### 3.2 Invite flow — existing user

If the email already exists in `auth.users`:
1. AcceptInvitePage detects the `signUp` error code `"User already registered"`.
2. Page switches to "Sign in" mode: shows password field + "You already have an account — sign in to join this workspace."
3. User signs in via `supabase.auth.signInWithPassword`.
4. Frontend calls the same `complete_invitation(token)` function — this time the user is already authenticated, so it skips user creation and just creates the `workspace_members` row + sets `accepted_at`.
5. Redirect to `/`.

### 3.3 Error states in AcceptInvitePage

| Error | User message |
|-------|-------------|
| Token not found | "Este convite não é válido." |
| Token expired | "Este convite expirou. Solicite um novo à Morph." |
| Token already accepted | "Este convite já foi usado. Tente fazer login diretamente." |
| Email mismatch | "Este convite não é para o seu e-mail." |

### 3.4 Login flow

1. User navigates to `/login` → email + password form.
2. `supabase.auth.signInWithPassword` → session established.
3. AuthContext calls `get_my_workspace()` RPC → receives `{ workspace_id, workspace_name, role }`.
4. If RPC returns null (user has no workspace_members row): show "Conta não configurada — entre em contato com a Morph." error screen. Do not spin indefinitely.
5. Redirect to `/`.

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
  expires_at    timestamptz NOT NULL DEFAULT now() + interval '7 days',
  created_at    timestamptz DEFAULT now()
)

-- Public share links are permanent (no expiry in v1).
board_public_links (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id   uuid REFERENCES boards(id) ON DELETE CASCADE,
  token      text UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  created_at timestamptz DEFAULT now()
)
```

### Migrations to existing tables

```sql
-- Step 1: Add nullable first (existing rows have no workspace_id yet)
ALTER TABLE boards ADD COLUMN workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE;
ALTER TABLE boards ADD COLUMN created_by   uuid REFERENCES auth.users(id);
ALTER TABLE boards ADD COLUMN updated_by   uuid REFERENCES auth.users(id);

-- Step 2: Backfill — see Migration Strategy §9
-- Step 3: Enforce NOT NULL after backfill
ALTER TABLE boards ALTER COLUMN workspace_id SET NOT NULL;
```

### updated_by trigger

`updated_by` is set via a DB trigger, not application code. The trigger fires `BEFORE UPDATE` on `boards` and sets `NEW.updated_by = auth.uid()`. This means `saveBoard()` and `renameBoard()` in `supabase.ts` do not need to change.

```sql
CREATE OR REPLACE FUNCTION set_updated_by()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$;

CREATE TRIGGER boards_set_updated_by
BEFORE UPDATE ON boards
FOR EACH ROW EXECUTE FUNCTION set_updated_by();
```

---

## 6. Postgres Functions (SECURITY DEFINER)

### `complete_invitation(token text) → { workspace_id, role }`

**Grants:** `REVOKE EXECUTE ON FUNCTION complete_invitation(text) FROM anon; GRANT EXECUTE TO authenticated;`
The first guard inside the function body must be: `IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;`

Called after the user is authenticated (new or existing). All steps run in a single transaction (function-level):
1. Locks the invitation row with `SELECT ... FOR UPDATE` to prevent concurrent acceptance.
2. Validates: `token = $1 AND accepted_at IS NULL AND expires_at > now()`. Raises specific exceptions for each failure case (not found / expired / already used).
3. Verifies `auth.email() = invitations.email`. Raises `'invitation email mismatch'` if not equal.
4. Inserts into `workspace_members (workspace_id, user_id, role)`.
5. Sets `invitations.accepted_at = now()`.
6. Returns `{ workspace_id, role }`.

Steps 4 and 5 are atomic — if either fails, the transaction rolls back and neither is committed.

No raw UPDATE on `invitations` is exposed via RLS. All invite acceptance goes through this function.

**Note:** `SECURITY DEFINER` functions must **never** issue `UPDATE` on the `boards` table directly, as the `updated_by` trigger would record the function owner instead of `auth.uid()`.

### `get_my_workspace() → { workspace_id, workspace_name, role } | null`

Called by AuthContext after sign-in. V1 enforces single workspace membership per user (one `workspace_members` row per `user_id`). Returns:

```sql
SELECT wm.workspace_id, w.name AS workspace_name, wm.role
FROM workspace_members wm
JOIN workspaces w ON w.id = wm.workspace_id
WHERE wm.user_id = auth.uid()
ORDER BY wm.workspace_id  -- deterministic in case of data inconsistency
LIMIT 1;
```

Returns `null` if the user has no workspace (e.g., invite not yet accepted). AuthContext must handle `null` by showing the "Conta não configurada" error screen — **never an infinite spinner**.

### `get_board_by_public_token(p_token text) → record | null`

Used by `PublicBoardView`. Bypasses RLS via SECURITY DEFINER. Returns **explicit columns only** (never `SELECT *`) to avoid leaking internal metadata:

```sql
SELECT b.id, b.name, b.nodes, b.edges
FROM board_public_links l
JOIN boards b ON b.id = l.board_id
WHERE l.token = p_token
LIMIT 1;
```

Columns `workspace_id`, `created_by`, `updated_by`, and `created_at` are **never returned** to unauthenticated callers.

`board_public_links.board_id` has `ON DELETE CASCADE` — if the board is deleted, the public link is automatically removed and this function returns `null`. Frontend shows "Board não encontrado" in that case.

---

## 7. Row-Level Security Policies

All write policies on `boards` are scoped to that specific board's workspace.

### `boards`

```sql
-- SELECT: workspace member (any role)
CREATE POLICY boards_select ON boards FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = boards.workspace_id
      AND user_id = auth.uid()
  )
);
-- Note: public board access uses get_board_by_public_token() SECURITY DEFINER,
-- not a session variable, so no additional SELECT policy is needed for anon access.

-- INSERT / UPDATE / DELETE: member of THIS board's workspace with write role
-- WITH CHECK ensures INSERT cannot target an arbitrary workspace_id
CREATE POLICY boards_write ON boards
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = boards.workspace_id
      AND user_id = auth.uid()
      AND role IN ('admin', 'editor')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = boards.workspace_id  -- NEW.workspace_id on INSERT
      AND user_id = auth.uid()
      AND role IN ('admin', 'editor')
  )
);
```

### `workspace_members`

```sql
CREATE POLICY wm_select ON workspace_members FOR SELECT USING (
  workspace_id IN (
    SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()
  )
);

CREATE POLICY wm_admin ON workspace_members FOR ALL USING (
  EXISTS (
    SELECT 1 FROM workspace_members wm2
    WHERE wm2.workspace_id = workspace_members.workspace_id
      AND wm2.user_id = auth.uid()
      AND wm2.role = 'admin'
  )
);
```

### `workspaces`

```sql
CREATE POLICY ws_select ON workspaces FOR SELECT USING (
  id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid())
);

CREATE POLICY ws_update ON workspaces FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = workspaces.id AND user_id = auth.uid() AND role = 'admin'
  )
);
```

### `invitations`

No RLS on UPDATE or anon SELECT. Admin can INSERT and SELECT for their workspace:

```sql
CREATE POLICY inv_admin ON invitations FOR ALL USING (
  EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = invitations.workspace_id
      AND user_id = auth.uid()
      AND role = 'admin'
  )
);
```

All token validation and acceptance happens inside `complete_invitation()`.

### `board_public_links`

```sql
CREATE POLICY bpl_write ON board_public_links FOR ALL USING (
  EXISTS (
    SELECT 1 FROM boards b
    JOIN workspace_members wm ON wm.workspace_id = b.workspace_id
    WHERE b.id = board_public_links.board_id
      AND wm.user_id = auth.uid()
      AND wm.role IN ('admin', 'editor')
  )
);
```

---

## 8. Frontend Architecture

### New routes

| Route | Component | Auth required |
|-------|-----------|---------------|
| `/login` | `LoginPage` | No |
| `/accept-invite` | `AcceptInvitePage` | No |
| `/share/:token` | `PublicBoardView` | No |
| `/` | `App` (canvas) | Yes — redirect to `/login` if unauthenticated |

### New files

```
src/
  pages/
    LoginPage.tsx          # Email + password form
    AcceptInvitePage.tsx   # Invite token → create/link account
    PublicBoardView.tsx    # Read-only canvas
  context/
    AuthContext.tsx        # Session, workspace, role
  components/
    ProtectedRoute.tsx     # Renders spinner while loading; redirects if unauthenticated
```

### AuthContext shape

```ts
type AuthContextValue = {
  user: User | null
  workspace: Workspace | null
  role: 'admin' | 'editor' | 'viewer' | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  loading: boolean  // true until BOTH session AND get_my_workspace() have resolved
}
```

`loading` remains `true` until both `supabase.auth.getSession()` and `get_my_workspace()` have settled. `ProtectedRoute` renders a full-screen spinner while `loading` is `true` and only evaluates `user`/`workspace` after it becomes `false`.

### Role-gating in UI

| Feature | admin | editor | viewer |
|---------|-------|--------|--------|
| Canvas editing | ✅ | ✅ | ❌ |
| Dock (add nodes) | ✅ | ✅ | ❌ |
| Context menu (full) | ✅ | ✅ | ❌ |
| Keyboard shortcuts (mutations) | ✅ | ✅ | ❌ |
| Board settings modal | ✅ | ✅ read-only | ❌ |
| Members / invite | ✅ | ❌ | ❌ |
| Generate public link | ✅ | ✅ | ❌ |
| Pan / zoom | ✅ | ✅ | ✅ |
| Open StepModal (view) | ✅ | ✅ | ✅ |

### PublicBoardView (`/share/:token`)

Loaded via `get_board_by_public_token(token)` — no auth required.

| Feature | Allowed |
|---------|---------|
| Pan / zoom | ✅ |
| Node selection (click) | ✅ |
| Open StepModal | ✅ (view-only: no edit controls, no checklist editing) |
| Copy node text | ✅ |
| View edge labels | ✅ |
| Download attachments in StepModal | ✅ |
| Follow embedded links | ✅ |
| Drag nodes | ❌ |
| Add nodes (Dock) | ❌ |
| Delete / duplicate nodes | ❌ |
| Keyboard mutation shortcuts | ❌ |
| Alignment bar | ❌ |
| Save / auto-save | ❌ |
| Board settings | ❌ |
| Share / export menu | ❌ |

Header shows: board name (read-only) + "Made with MorphBoard" badge + "Sign in to edit" button (non-blocking, links to `/login`).

If `get_board_by_public_token` returns null: show "Board não encontrado" full-screen message.

---

## 9. App.tsx Refactor Scope

The refactor is a **parallel track** — it does not block auth deployment.

**Minimum changes required before auth wiring:**
1. Add React Router (`react-router-dom`) to `main.tsx`, wrap app in `<BrowserRouter>`.
2. Create `src/context/AuthContext.tsx` and `src/components/ProtectedRoute.tsx` (new files, no App.tsx changes needed).
3. Define routes in `main.tsx`: `/login`, `/accept-invite`, `/share/:token`, `/` (protected).

**Broader App.tsx decomposition** (Header, FlowCanvas, modals → separate files) is a separate commit on its own branch, with no auth dependency.

---

## 10. Migration Strategy

```
Step 1: Create new tables (workspaces, workspace_members, invitations, board_public_links)
Step 2: ALTER TABLE boards ADD COLUMN workspace_id (nullable), created_by, updated_by
Step 3: INSERT INTO workspaces (name) VALUES ('Morph') → note the UUID as <morph_id>
Step 4: UPDATE boards SET workspace_id = '<morph_id>'
Step 5: Verify — assert SELECT count(*) FROM boards WHERE workspace_id IS NULL = 0
Step 6: ALTER TABLE boards ALTER COLUMN workspace_id SET NOT NULL
Step 7: INSERT INTO workspace_members for each existing auth.users → role 'admin', workspace_id = '<morph_id>'
Step 8: Verify — assert count of auth.users with no workspace_members row = 0
Step 9: Add updated_by trigger (set_updated_by)
Step 10: ENABLE ROW LEVEL SECURITY on all 5 tables + apply all policies
Step 11: Smoke test — confirm existing boards readable, confirm cross-workspace blocked
```

### Rollback

```sql
-- Disable RLS (data remains accessible without filtering)
ALTER TABLE boards DISABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members DISABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces DISABLE ROW LEVEL SECURITY;
ALTER TABLE invitations DISABLE ROW LEVEL SECURITY;
ALTER TABLE board_public_links DISABLE ROW LEVEL SECURITY;

-- Full schema revert (only if needed — drops all new tables and columns)
DROP TABLE IF EXISTS board_public_links, invitations, workspace_members, workspaces CASCADE;
ALTER TABLE boards DROP COLUMN IF EXISTS workspace_id, DROP COLUMN IF EXISTS created_by, DROP COLUMN IF EXISTS updated_by;
DROP TRIGGER IF EXISTS boards_set_updated_by ON boards;
DROP FUNCTION IF EXISTS set_updated_by, complete_invitation, get_my_workspace, get_board_by_public_token;
```

---

## 11. Out of Scope (v1)

- Multiple workspace membership per user.
- Workspace-level billing / plan tiers.
- Real-time multiplayer (collaborative editing).
- SSO / SAML.
- Full audit log (but `updated_by` on boards is in scope).
- Admin panel UI (Morph uses Supabase Dashboard for workspace provisioning).
- Public link expiry (links are permanent in v1).
