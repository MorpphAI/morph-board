# Auth + Multi-Tenant Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add email+password authentication and workspace-based multi-tenancy to MorphBoard, including Supabase schema migrations, RLS policies, and all frontend auth flows.

**Architecture:** Supabase Auth for email+password sessions. Postgres RLS enforces workspace isolation — all write policies are scoped to the board's specific workspace. Three SECURITY DEFINER functions handle invite acceptance, workspace resolution, and public board access. React Router added to main.tsx; AuthContext provides session + workspace + role to the component tree.

**Tech Stack:** React 18, TypeScript, Vite, react-router-dom v6, @supabase/supabase-js v2, Supabase Auth, Postgres RLS

**Prerequisite:** Refactor plan (`2026-03-16-refactor-deploy.md`) must be complete and deployed before starting this plan.

---

## Chunk 1: Install dependencies + Router setup

### Task 1: Add react-router-dom

**Files:**
- Modify: `package.json`
- Modify: `src/main.tsx`

- [ ] **Step 1: Install**

```bash
npm install react-router-dom
npm install --save-dev @types/react-router-dom
```

- [ ] **Step 2: Update `src/main.tsx`**

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App'
import { LoginPage }         from './pages/LoginPage'
import { AcceptInvitePage }  from './pages/AcceptInvitePage'
import { PublicBoardView }   from './pages/PublicBoardView'
import { ProtectedRoute }    from './components/ProtectedRoute'
import { AuthProvider }      from './context/AuthContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login"          element={<LoginPage />} />
          <Route path="/accept-invite"  element={<AcceptInvitePage />} />
          <Route path="/share/:token"   element={<PublicBoardView />} />
          <Route path="/"               element={<ProtectedRoute><App /></ProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
)
```

> These imports will fail until later tasks create the files. Keep them commented out with `// TODO:` until each file is created, uncommenting progressively.

- [ ] **Step 3: Build check**

```bash
npm run build
```
Expected: exits 0 (with TODO comments keeping unresolved imports out).

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json src/main.tsx
git commit -m "chore: add react-router-dom, scaffold routes in main.tsx"
```

---

## Chunk 2: Supabase schema migrations

### Task 2: Write migration SQL files

**Files:**
- Create: `supabase/migrations/001_workspaces.sql`
- Create: `supabase/migrations/002_boards_columns.sql`
- Create: `supabase/migrations/003_rls_policies.sql`
- Create: `supabase/migrations/004_functions.sql`
- Create: `supabase/migrations/005_updated_by_trigger.sql`
- Create: `supabase/migrations/rollback.sql`

- [ ] **Step 1: Create `supabase/migrations/001_workspaces.sql`**

```sql
-- New tables for multi-tenancy

CREATE TABLE workspaces (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE workspace_members (
  workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id      uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  role         text CHECK (role IN ('admin','editor','viewer')),
  PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE invitations (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE,
  email        text NOT NULL,
  role         text CHECK (role IN ('admin','editor','viewer')),
  token        text UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  accepted_at  timestamptz,
  expires_at   timestamptz NOT NULL DEFAULT now() + interval '7 days',
  created_at   timestamptz DEFAULT now()
);

-- Public share links are permanent (no expiry in v1)
CREATE TABLE board_public_links (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id  uuid REFERENCES boards(id) ON DELETE CASCADE,
  token     text UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  created_at timestamptz DEFAULT now()
);
```

- [ ] **Step 2: Create `supabase/migrations/002_boards_columns.sql`**

```sql
-- Run BEFORE enabling RLS. workspace_id is nullable first (backfilled below).
ALTER TABLE boards ADD COLUMN workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE;
ALTER TABLE boards ADD COLUMN created_by   uuid REFERENCES auth.users(id);
ALTER TABLE boards ADD COLUMN updated_by   uuid REFERENCES auth.users(id);

-- DATA MIGRATION — run inside a single transaction:
BEGIN;

-- 1. Create the Morph workspace (copy the generated UUID — you'll need it)
INSERT INTO workspaces (name) VALUES ('Morph') RETURNING id;
-- Note the returned UUID and replace <MORPH_WORKSPACE_ID> below.

-- 2. Backfill all existing boards
UPDATE boards SET workspace_id = '<MORPH_WORKSPACE_ID>';

-- 3. Verify
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM boards WHERE workspace_id IS NULL) THEN
    RAISE EXCEPTION 'Backfill incomplete — aborting migration';
  END IF;
END $$;

-- 4. Enforce NOT NULL
ALTER TABLE boards ALTER COLUMN workspace_id SET NOT NULL;

-- 5. Add existing auth users to the workspace as admins
INSERT INTO workspace_members (workspace_id, user_id, role)
SELECT '<MORPH_WORKSPACE_ID>', id, 'admin'
FROM auth.users
ON CONFLICT DO NOTHING;

-- 6. Verify all users have workspace membership
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM auth.users u
    WHERE NOT EXISTS (
      SELECT 1 FROM workspace_members wm WHERE wm.user_id = u.id
    )
  ) THEN
    RAISE EXCEPTION 'Some users have no workspace_members row — aborting';
  END IF;
END $$;

COMMIT;
```

- [ ] **Step 3: Create `supabase/migrations/003_rls_policies.sql`**

```sql
-- Enable RLS on all relevant tables
ALTER TABLE boards           ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces       ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE board_public_links ENABLE ROW LEVEL SECURITY;

-- BOARDS
CREATE POLICY boards_select ON boards FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = boards.workspace_id AND user_id = auth.uid()
  )
);

CREATE POLICY boards_write ON boards
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = boards.workspace_id
      AND user_id = auth.uid()
      AND role IN ('admin','editor')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = boards.workspace_id
      AND user_id = auth.uid()
      AND role IN ('admin','editor')
  )
);

-- WORKSPACE_MEMBERS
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

-- WORKSPACES
CREATE POLICY ws_select ON workspaces FOR SELECT USING (
  id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid())
);

CREATE POLICY ws_update ON workspaces FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = workspaces.id AND user_id = auth.uid() AND role = 'admin'
  )
);

-- INVITATIONS — only admins can manage; no anon access
CREATE POLICY inv_admin ON invitations FOR ALL USING (
  EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = invitations.workspace_id
      AND user_id = auth.uid()
      AND role = 'admin'
  )
);

-- BOARD_PUBLIC_LINKS — write requires editor/admin of that board's workspace
CREATE POLICY bpl_write ON board_public_links FOR ALL USING (
  EXISTS (
    SELECT 1 FROM boards b
    JOIN workspace_members wm ON wm.workspace_id = b.workspace_id
    WHERE b.id = board_public_links.board_id
      AND wm.user_id = auth.uid()
      AND wm.role IN ('admin','editor')
  )
);
```

- [ ] **Step 4: Create `supabase/migrations/004_functions.sql`**

```sql
-- complete_invitation: called after user is authenticated (new or existing)
CREATE OR REPLACE FUNCTION complete_invitation(p_token text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  inv invitations%ROWTYPE;
  v_user_email text;
BEGIN
  -- Guard: must be authenticated
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  -- Lock the invitation row to prevent concurrent acceptance (TOCTOU)
  SELECT * INTO inv FROM invitations WHERE token = p_token FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invitation_not_found';
  END IF;

  IF inv.expires_at < now() THEN
    RAISE EXCEPTION 'invitation_expired';
  END IF;

  IF inv.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'invitation_already_used';
  END IF;

  -- Verify the logged-in user's email matches the invitation email
  SELECT email INTO v_user_email FROM auth.users WHERE id = auth.uid();
  IF v_user_email IS DISTINCT FROM inv.email THEN
    RAISE EXCEPTION 'invitation_email_mismatch';
  END IF;

  -- Create workspace membership
  INSERT INTO workspace_members (workspace_id, user_id, role)
  VALUES (inv.workspace_id, auth.uid(), inv.role)
  ON CONFLICT DO NOTHING;

  -- Mark invitation as accepted
  UPDATE invitations SET accepted_at = now() WHERE id = inv.id;

  RETURN json_build_object('workspace_id', inv.workspace_id, 'role', inv.role);
END;
$$;

REVOKE EXECUTE ON FUNCTION complete_invitation(text) FROM anon;
GRANT  EXECUTE ON FUNCTION complete_invitation(text) TO authenticated;


-- get_my_workspace: called by AuthContext after sign-in
CREATE OR REPLACE FUNCTION get_my_workspace()
RETURNS json
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT json_build_object(
    'workspace_id',   wm.workspace_id,
    'workspace_name', w.name,
    'role',           wm.role
  )
  FROM workspace_members wm
  JOIN workspaces w ON w.id = wm.workspace_id
  WHERE wm.user_id = auth.uid()
  ORDER BY wm.workspace_id
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION get_my_workspace() TO authenticated;


-- get_board_by_public_token: public board access, bypasses RLS
CREATE OR REPLACE FUNCTION get_board_by_public_token(p_token text)
RETURNS json
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT json_build_object(
    'id',    b.id,
    'name',  b.name,
    'nodes', b.nodes,
    'edges', b.edges
  )
  FROM board_public_links l
  JOIN boards b ON b.id = l.board_id
  WHERE l.token = p_token
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION get_board_by_public_token(text) TO anon, authenticated;
```

- [ ] **Step 5: Create `supabase/migrations/005_updated_by_trigger.sql`**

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

- [ ] **Step 6: Create `supabase/migrations/rollback.sql`**

```sql
-- ROLLBACK — run in case migration fails. Reverses everything in dependency order.

-- 1. Disable RLS
ALTER TABLE boards              DISABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members   DISABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces          DISABLE ROW LEVEL SECURITY;
ALTER TABLE invitations         DISABLE ROW LEVEL SECURITY;
ALTER TABLE board_public_links  DISABLE ROW LEVEL SECURITY;

-- 2. Drop triggers and functions
DROP TRIGGER  IF EXISTS boards_set_updated_by ON boards;
DROP FUNCTION IF EXISTS set_updated_by();
DROP FUNCTION IF EXISTS complete_invitation(text);
DROP FUNCTION IF EXISTS get_my_workspace();
DROP FUNCTION IF EXISTS get_board_by_public_token(text);

-- 3. Drop columns from boards
ALTER TABLE boards DROP COLUMN IF EXISTS workspace_id;
ALTER TABLE boards DROP COLUMN IF EXISTS created_by;
ALTER TABLE boards DROP COLUMN IF EXISTS updated_by;

-- 4. Drop tables (CASCADE removes policies and FK constraints)
DROP TABLE IF EXISTS board_public_links CASCADE;
DROP TABLE IF EXISTS invitations        CASCADE;
DROP TABLE IF EXISTS workspace_members  CASCADE;
DROP TABLE IF EXISTS workspaces         CASCADE;
```

- [ ] **Step 7: Apply migrations in Supabase Dashboard SQL editor**

Run in this exact order — **functions MUST be created before RLS is enabled**:
1. `001_workspaces.sql`
2. `002_boards_columns.sql` part A (ADD COLUMN only — stop before the BEGIN block):
   ```sql
   ALTER TABLE boards ADD COLUMN workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE;
   ALTER TABLE boards ADD COLUMN created_by   uuid REFERENCES auth.users(id);
   ALTER TABLE boards ADD COLUMN updated_by   uuid REFERENCES auth.users(id);
   ```
3. Run the backfill separately (fill in `<MORPH_WORKSPACE_ID>` from step 1):
   ```sql
   UPDATE boards SET workspace_id = '<MORPH_WORKSPACE_ID>';
   ```
4. Verify:
   ```sql
   SELECT count(*) FROM boards WHERE workspace_id IS NULL;  -- must be 0
   ```
5. Only after verification = 0, run:
   ```sql
   ALTER TABLE boards ALTER COLUMN workspace_id SET NOT NULL;
   ```
6. Add workspace_members for existing users (fill in `<MORPH_WORKSPACE_ID>`):
   ```sql
   INSERT INTO workspace_members (workspace_id, user_id, role)
   SELECT '<MORPH_WORKSPACE_ID>', id, 'admin' FROM auth.users ON CONFLICT DO NOTHING;
   ```
7. Verify all users covered:
   ```sql
   SELECT count(*) FROM auth.users u
   WHERE NOT EXISTS (SELECT 1 FROM workspace_members wm WHERE wm.user_id = u.id);
   -- must be 0
   ```
8. `004_functions.sql` ← **functions before RLS**
9. `005_updated_by_trigger.sql`
10. `003_rls_policies.sql` ← **RLS last**

- [ ] **Step 8: Smoke test in Supabase SQL editor**

```sql
-- Should return all boards (you're authenticated as service role)
SELECT id, name, workspace_id FROM boards LIMIT 5;

-- Should return null for unauthenticated (anon) call — test this via API
SELECT * FROM boards; -- via anon key → should return 0 rows
```

- [ ] **Step 9: Commit migration files**

```bash
git add supabase/
git commit -m "feat: add Supabase schema migrations for auth + multi-tenant"
```

---

## Chunk 3: AuthContext + ProtectedRoute

### Task 3: Create `src/context/AuthContext.tsx`

**Files:**
- Create: `src/context/AuthContext.tsx`
- Create: `src/components/ProtectedRoute.tsx`

- [ ] **Step 1: Create `src/context/AuthContext.tsx`**

```tsx
// src/context/AuthContext.tsx
import { createContext, useContext, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

type Workspace = { workspace_id: string; workspace_name: string; role: 'admin' | 'editor' | 'viewer' }

type AuthContextValue = {
  user: User | null
  workspace: Workspace | null
  role: 'admin' | 'editor' | 'viewer' | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  loading: boolean
  configError: boolean  // true when user is authenticated but has no workspace
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user,        setUser]        = useState<User | null>(null)
  const [workspace,   setWorkspace]   = useState<Workspace | null>(null)
  const [loading,     setLoading]     = useState(true)
  const [configError, setConfigError] = useState(false)

  async function loadWorkspace() {
    const { data, error } = await supabase.rpc('get_my_workspace')
    if (error || !data) {
      setWorkspace(null)
      setConfigError(true)
    } else {
      setWorkspace(data as Workspace)
      setConfigError(false)
    }
  }

  useEffect(() => {
    // Single source of truth: onAuthStateChange handles ALL auth state transitions
    // including the initial session (INITIAL_SESSION event).
    // getSession() is only used to set loading=false if no session exists at mount.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setUser(session.user)
        await loadWorkspace()
      } else {
        // Covers SIGNED_OUT, TOKEN_REFRESHED failure, USER_DELETED
        setUser(null)
        setWorkspace(null)
        setConfigError(false)
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{
      user,
      workspace,
      role: workspace?.role ?? null,
      signIn,
      signOut,
      loading,
      configError,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
```

- [ ] **Step 2: Create `src/components/ProtectedRoute.tsx`**

```tsx
// src/components/ProtectedRoute.tsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, configError } = useAuth()

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0e1117' }}>
        <div style={{ width: 32, height: 32, border: '3px solid #5B6EF5', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  if (configError) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0e1117', color: '#94a3b8', fontFamily: "'DM Sans', sans-serif", gap: 12 }}>
        <p style={{ fontSize: 16, color: '#f1f5f9' }}>Conta não configurada</p>
        <p style={{ fontSize: 14 }}>Entre em contato com a Morph para receber seu convite.</p>
      </div>
    )
  }

  return <>{children}</>
}
```

- [ ] **Step 3: Uncomment imports in main.tsx**

Uncomment `AuthProvider` and `ProtectedRoute` imports added in Task 1.

- [ ] **Step 4: Build check**

```bash
npm run build
```
Expected: exits 0 (LoginPage, AcceptInvitePage, PublicBoardView still commented out in main.tsx).

- [ ] **Step 5: Commit**

```bash
git add src/context/AuthContext.tsx src/components/ProtectedRoute.tsx src/main.tsx
git commit -m "feat: add AuthContext with Supabase session + workspace resolution"
```

---

## Chunk 4: Login page

### Task 4: Create `src/pages/LoginPage.tsx`

**Files:**
- Create: `src/pages/LoginPage.tsx`

- [ ] **Step 1: Create the file**

```tsx
// src/pages/LoginPage.tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState<string | null>(null)

  async function handleSubmit() {
    setLoading(true)
    setError(null)
    try {
      await signIn(email, password)
      navigate('/')
    } catch (e: unknown) {
      setError('E-mail ou senha incorretos.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '100vh', background: '#0e1117', fontFamily: "'DM Sans', sans-serif",
    }}>
      <div style={{
        width: 360, padding: '40px 36px', background: '#161b27',
        borderRadius: 16, border: '1px solid #2a3347',
        boxShadow: '0 24px 64px rgba(0,0,0,0.4)',
      }}>
        {/* Logo / Brand */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 40, height: 40, background: '#5B6EF5', borderRadius: 10, margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: '#fff', fontSize: 20, fontWeight: 700 }}>M</span>
          </div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#f1f5f9' }}>MorphBoard</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>Entre na sua conta</p>
        </div>

        {/* Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="email" style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#94a3b8', marginBottom: 6 }}>
              E-mail
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder="voce@empresa.com"
              style={{
                width: '100%', boxSizing: 'border-box', padding: '10px 12px',
                background: '#1e2433', border: '1px solid #2a3347', borderRadius: 8,
                color: '#f1f5f9', fontSize: 14, outline: 'none',
              }}
            />
          </div>

          <div>
            <label htmlFor="password" style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#94a3b8', marginBottom: 6 }}>
              Senha
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder="••••••••"
              style={{
                width: '100%', boxSizing: 'border-box', padding: '10px 12px',
                background: '#1e2433', border: '1px solid #2a3347', borderRadius: 8,
                color: '#f1f5f9', fontSize: 14, outline: 'none',
              }}
            />
          </div>

          {error && (
            <p style={{ margin: 0, fontSize: 13, color: '#f87171', textAlign: 'center' }}>{error}</p>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading || !email || !password}
            style={{
              padding: '11px', background: loading ? '#4158c4' : '#5B6EF5',
              border: 'none', borderRadius: 8, color: '#fff', fontSize: 14,
              fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: "'DM Sans', sans-serif",
              opacity: (!email || !password) ? 0.6 : 1,
              minHeight: 44,
            }}
          >
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Uncomment LoginPage import in main.tsx**

- [ ] **Step 3: Build check + manual test**

```bash
npm run build && npm run dev
```

Navigate to `http://localhost:5173/login`. Verify:
- [ ] Page renders with dark theme
- [ ] Login with wrong credentials shows error
- [ ] Login with correct credentials redirects to `/`
- [ ] Unauthenticated visit to `/` redirects to `/login`

- [ ] **Step 4: Commit**

```bash
git add src/pages/LoginPage.tsx src/main.tsx
git commit -m "feat: add LoginPage with email+password auth"
```

---

## Chunk 5: Accept invite page

### Task 5: Create `src/pages/AcceptInvitePage.tsx`

**Files:**
- Create: `src/pages/AcceptInvitePage.tsx`

- [ ] **Step 1: Create the file**

```tsx
// src/pages/AcceptInvitePage.tsx
import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type Mode = 'new-user' | 'existing-user' | 'error' | 'loading'

const ERROR_MESSAGES: Record<string, string> = {
  invitation_not_found:   'Este convite não é válido.',
  invitation_expired:     'Este convite expirou. Solicite um novo à Morph.',
  invitation_already_used:'Este convite já foi usado. Tente fazer login diretamente.',
  invitation_email_mismatch: 'Este convite não é para o seu e-mail.',
}

export function AcceptInvitePage() {
  const [searchParams]              = useSearchParams()
  const token                       = searchParams.get('token') ?? ''
  const navigate                    = useNavigate()
  const [mode,     setMode]         = useState<Mode>('new-user')
  const [email,    setEmail]        = useState('')
  const [password, setPassword]     = useState('')
  const [loading,  setLoading]      = useState(false)
  const [error,    setError]        = useState<string | null>(null)

  // If token is missing, show error immediately
  useEffect(() => {
    if (!token) setMode('error')
  }, [token])

  async function handleNewUser() {
    setLoading(true)
    setError(null)
    try {
      const { error: signUpError } = await supabase.auth.signUp({ email, password })
      if (signUpError) {
        // Check by error code (stable API), not message string (unstable)
        // AuthApiError status 400 with message matching 'already registered' or
        // code 'user_already_exists' indicates an existing account.
        const isExisting = signUpError.status === 400 &&
          (signUpError.message.toLowerCase().includes('already registered') ||
           (signUpError as unknown as { code?: string }).code === 'user_already_exists')
        if (isExisting) {
          // User exists — switch to sign-in flow
          setMode('existing-user')
          setLoading(false)
          return
        }
        throw signUpError
      }
      // If signUp succeeds but session is null, email confirmation is required.
      // In that case, complete_invitation cannot be called yet.
      // NOTE: For MorphBoard, disable email confirmation in Supabase Dashboard
      // (Auth → Settings → "Enable email confirmations" → OFF) so signUp
      // immediately creates a session. This is acceptable since users are invited
      // by Morph and not self-registering from the public.
      // Complete invitation after signup
      await completeInvitation()
    } catch (e: unknown) {
      const msg = (e as Error).message ?? 'Erro desconhecido'
      setError(ERROR_MESSAGES[msg] ?? 'Ocorreu um erro. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  async function handleExistingUser() {
    setLoading(true)
    setError(null)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) throw new Error('Senha incorreta.')
      await completeInvitation()
    } catch (e: unknown) {
      setError((e as Error).message ?? 'Erro ao entrar.')
    } finally {
      setLoading(false)
    }
  }

  async function completeInvitation() {
    const { data, error } = await supabase.rpc('complete_invitation', { p_token: token })
    if (error) {
      throw new Error(error.message)
    }
    navigate('/')
  }

  if (mode === 'error') {
    return <ErrorScreen message="Este link de convite não é válido." />
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '100vh', background: '#0e1117', fontFamily: "'DM Sans', sans-serif",
    }}>
      <div style={{
        width: 360, padding: '40px 36px', background: '#161b27',
        borderRadius: 16, border: '1px solid #2a3347',
        boxShadow: '0 24px 64px rgba(0,0,0,0.4)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ width: 40, height: 40, background: '#5B6EF5', borderRadius: 10, margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: '#fff', fontSize: 20, fontWeight: 700 }}>M</span>
          </div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#f1f5f9' }}>Você foi convidado</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
            {mode === 'existing-user'
              ? 'Você já tem uma conta. Entre para aceitar o convite.'
              : 'Crie sua conta para acessar o MorphBoard.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="invite-email" style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#94a3b8', marginBottom: 6 }}>E-mail</label>
            <input
              id="invite-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="voce@empresa.com"
              style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', background: '#1e2433', border: '1px solid #2a3347', borderRadius: 8, color: '#f1f5f9', fontSize: 14, outline: 'none' }}
            />
          </div>

          <div>
            <label htmlFor="invite-password" style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#94a3b8', marginBottom: 6 }}>
              {mode === 'existing-user' ? 'Sua senha' : 'Crie uma senha'}
            </label>
            <input
              id="invite-password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (mode === 'existing-user' ? handleExistingUser() : handleNewUser())}
              placeholder="••••••••"
              style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', background: '#1e2433', border: '1px solid #2a3347', borderRadius: 8, color: '#f1f5f9', fontSize: 14, outline: 'none' }}
            />
          </div>

          {error && <p style={{ margin: 0, fontSize: 13, color: '#f87171', textAlign: 'center' }}>{error}</p>}

          <button
            onClick={mode === 'existing-user' ? handleExistingUser : handleNewUser}
            disabled={loading || !email || !password}
            style={{
              padding: '11px', background: '#5B6EF5', border: 'none', borderRadius: 8,
              color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer',
              fontFamily: "'DM Sans', sans-serif", opacity: (!email || !password) ? 0.6 : 1,
              minHeight: 44,
            }}
          >
            {loading ? 'Aguarde…' : (mode === 'existing-user' ? 'Entrar e aceitar convite' : 'Criar conta')}
          </button>
        </div>
      </div>
    </div>
  )
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0e1117', fontFamily: "'DM Sans', sans-serif" }}>
      <p style={{ color: '#94a3b8', fontSize: 16 }}>{message}</p>
    </div>
  )
}
```

- [ ] **Step 2: Uncomment AcceptInvitePage import in main.tsx**

- [ ] **Step 3: Build check**

```bash
npm run build
```
Expected: exits 0.

- [ ] **Step 4: Manual test**

Create a test invitation row directly in Supabase:
```sql
INSERT INTO invitations (workspace_id, email, role)
VALUES ('<morph_workspace_id>', 'test@example.com', 'editor')
RETURNING token;
```
Navigate to `http://localhost:5173/accept-invite?token=<token>`. Verify:
- [ ] Form shows with "Você foi convidado" heading
- [ ] Signup with new email creates account and redirects to `/`
- [ ] Existing email shows "already have an account" mode

- [ ] **Step 5: Commit**

```bash
git add src/pages/AcceptInvitePage.tsx src/main.tsx
git commit -m "feat: add AcceptInvitePage with new-user and existing-user invite flows"
```

---

## Chunk 6: Public board view

### Task 6: Create `src/pages/PublicBoardView.tsx`

**Files:**
- Create: `src/pages/PublicBoardView.tsx`

- [ ] **Step 1: Create the file**

```tsx
// src/pages/PublicBoardView.tsx
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Controls, type NodeTypes } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { supabase } from '../lib/supabase'
import { StepNode }       from '../components/StepNode'
import { EmotionNode }    from '../components/EmotionNode'
import { TouchpointNode } from '../components/TouchpointNode'
import { StickyNode }     from '../components/StickyNode'
import { LaneNode }       from '../components/LaneNode'
import { ShapeNode }      from '../components/ShapeNode'
import { TextNode }       from '../components/TextNode'
import { ArrowNode }      from '../components/ArrowNode'
import { EditableEdge }   from '../components/EditableEdge'
import type { Node, Edge } from '@xyflow/react'

const nodeTypes: NodeTypes = {
  step: StepNode, emotion: EmotionNode, touchpoint: TouchpointNode,
  sticky: StickyNode, lane: LaneNode, shape: ShapeNode,
  text: TextNode, arrow: ArrowNode,
}
const edgeTypes = { editable: EditableEdge }

type BoardData = { id: string; name: string; nodes: Node[]; edges: Edge[] }

export function PublicBoardView() {
  const { token }                  = useParams<{ token: string }>()
  const [board,   setBoard]        = useState<BoardData | null>(null)
  const [loading, setLoading]      = useState(true)
  const [notFound, setNotFound]    = useState(false)

  useEffect(() => {
    if (!token) { setNotFound(true); setLoading(false); return }
    supabase.rpc('get_board_by_public_token', { p_token: token })
      .then(({ data, error }) => {
        if (error || !data) setNotFound(true)
        else setBoard(data as BoardData)
        setLoading(false)
      })
  }, [token])

  if (loading) {
    return <LoadingScreen />
  }

  if (notFound || !board) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0e1117', fontFamily: "'DM Sans', sans-serif" }}>
        <p style={{ color: '#94a3b8', fontSize: 16 }}>Board não encontrado.</p>
      </div>
    )
  }

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', background: '#0e1117' }}>
      {/* Minimal header */}
      <div style={{
        height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 20px', background: '#161b27', borderBottom: '1px solid #1e2433',
        fontFamily: "'DM Sans', sans-serif",
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 26, height: 26, background: '#5B6EF5', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: '#fff', fontSize: 13, fontWeight: 700 }}>M</span>
          </div>
          <span style={{ fontSize: 14, fontWeight: 600, color: '#f1f5f9' }}>{board.name}</span>
          <span style={{ fontSize: 12, color: '#475569', background: '#1e2433', padding: '2px 8px', borderRadius: 4 }}>Somente leitura</span>
        </div>
        <a
          href="/login"
          style={{
            fontSize: 13, fontWeight: 600, color: '#5B6EF5', textDecoration: 'none',
            padding: '6px 14px', border: '1px solid #5B6EF5', borderRadius: 7,
            minHeight: 32, display: 'flex', alignItems: 'center',
          }}
        >
          Entrar para editar
        </a>
      </div>

      {/* Read-only canvas */}
      <div style={{ flex: 1 }}>
        <ReactFlowProvider>
          <ReactFlow
            nodes={board.nodes}
            edges={board.edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
            zoomOnDoubleClick={false}
            fitView
          >
            <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#1e2433" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </ReactFlowProvider>
      </div>

      {/* Made with MorphBoard footer */}
      <div style={{ textAlign: 'center', padding: '8px', fontSize: 11, color: '#374160', fontFamily: "'DM Sans', sans-serif" }}>
        Feito com <strong style={{ color: '#5B6EF5' }}>MorphBoard</strong>
      </div>
    </div>
  )
}

function LoadingScreen() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0e1117' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #5B6EF5', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
```

- [ ] **Step 2: Uncomment PublicBoardView import in main.tsx**

- [ ] **Step 3: Build check**

```bash
npm run build
```
Expected: exits 0.

- [ ] **Step 4: Manual test**

Create a board_public_links row:
```sql
INSERT INTO board_public_links (board_id)
SELECT id FROM boards LIMIT 1
RETURNING token;
```
Navigate to `http://localhost:5173/share/<token>`. Verify:
- [ ] Canvas loads read-only
- [ ] Cannot drag nodes
- [ ] "Entrar para editar" link is shown
- [ ] Invalid token shows "Board não encontrado"

- [ ] **Step 5: Commit**

```bash
git add src/pages/PublicBoardView.tsx src/main.tsx
git commit -m "feat: add PublicBoardView read-only canvas for shared board links"
```

---

## Chunk 7: Wire auth into App + Header + sign out

### Task 7: Integrate auth into existing App

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/Header/Header.tsx`
- Modify: `src/lib/supabase.ts`

- [ ] **Step 1: Update `src/lib/supabase.ts`**

Add `createPublicLink` and `deletePublicLink` helpers at the bottom:

```ts
/** Create a public share link for a board. Returns the token. */
export async function createPublicLink(boardId: string): Promise<string> {
  const { data, error } = await supabase
    .from('board_public_links')
    .insert({ board_id: boardId })
    .select('token')
    .single()
  if (error) throw error
  return data.token
}

/** Delete all public links for a board. */
export async function deletePublicLink(boardId: string): Promise<void> {
  const { error } = await supabase
    .from('board_public_links')
    .delete()
    .eq('board_id', boardId)
  if (error) throw error
}
```

- [ ] **Step 2: Add sign-out button to Header**

In `src/components/Header/Header.tsx`, import `useAuth` and add a sign-out button:

```tsx
import { useAuth } from '../../context/AuthContext'

// Inside Header component:
const { signOut, role } = useAuth()

// Add a sign-out button in the header (near settings icon):
<button
  onClick={signOut}
  aria-label="Sair"
  title="Sair"
  style={{ /* same style as other header icon buttons */ }}
>
  <LogOut size={16} />
</button>
```

Import `LogOut` from lucide-react.

- [ ] **Step 3: Add role-gating to FlowCanvas**

In `src/canvas/FlowCanvas.tsx`, import `useAuth` and apply viewer restrictions:

```tsx
import { useAuth } from '../context/AuthContext'

// Inside FlowCanvas component, near the top:
const { role } = useAuth()
const isViewer = role === 'viewer'

// Pass isViewer to Dock — hide it for viewers:
{!isViewer && <Dock onAddNode={handleAddNode} />}

// Disable mutation keyboard shortcuts for viewers:
// In the keyboard shortcut useEffect, add at the VERY TOP of the handler:
if (isViewer) return
```

> `PublicBoardView` does NOT use `FlowCanvas` — it creates its own minimal `ReactFlow` instance with all mutation props disabled at the library level (`nodesDraggable={false}`, etc.). There is no keyboard shortcut handler in `PublicBoardView` and it does not use `AuthContext`. This avoids any dependency on auth state in the public view.

- [ ] **Step 4: Add editor read-only mode to BoardSettingsModal**

In `src/components/modals/BoardSettingsModal.tsx`, pass `role` as a prop and apply read-only state for editors:

```tsx
// BoardSettingsModal receives role prop
type Props = { /* existing props */ role: 'admin' | 'editor' | 'viewer' | null }

// Disable inputs and hide save button for non-admins:
const canEdit = role === 'admin'

<input
  value={name}
  onChange={canEdit ? (e) => setName(e.target.value) : undefined}
  disabled={!canEdit}
  // ...
/>
{canEdit && <button onClick={handleSave}>Salvar</button>}
```

Viewers should not see the modal at all — add a guard in the Header to only show the settings button for admins and editors.

- [ ] **Step 4: Build check**

```bash
npm run build
```
Expected: exits 0.

- [ ] **Step 5: Full integration test**

```bash
npm run dev
```

Test all auth flows:
- [ ] `/login` → correct credentials → lands on canvas
- [ ] `/login` → wrong credentials → shows error
- [ ] Sign out → redirects to `/login`
- [ ] `/accept-invite?token=<valid>` → new user → joins workspace → lands on canvas
- [ ] `/share/<valid_token>` → read-only canvas visible without login
- [ ] `/share/<invalid_token>` → "Board não encontrado"
- [ ] Viewer role → Dock hidden, keyboard shortcuts disabled
- [ ] Editor role → full canvas
- [ ] Admin role → full canvas + members visible in settings

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx src/components/Header/Header.tsx src/lib/supabase.ts src/canvas/FlowCanvas.tsx
git commit -m "feat: wire auth into App — role gating, sign out, public link helpers"
```

---

## Chunk 8: Final deploy

### Task 8: Deploy auth to production

> **HARD DEPENDENCY:** SQL migrations (Task 2, steps 1–10) MUST be applied to the **production** Supabase project before deploying the frontend. If you deploy the frontend first, users will see RPC errors (`get_my_workspace not found`) and RLS violations on all board queries. Apply migrations → verify → then deploy.

- [ ] **Step 1: Apply all migrations to production Supabase project**

Follow Task 2 Step 7 exactly against the production Supabase project URL (not a local/staging project).

- [ ] **Step 2: Verify production Supabase state**

```sql
-- All boards have workspace_id
SELECT count(*) FROM boards WHERE workspace_id IS NULL;  -- must be 0
-- Functions exist
SELECT routine_name FROM information_schema.routines WHERE routine_name IN ('complete_invitation','get_my_workspace','get_board_by_public_token');  -- must return 3 rows
-- RLS is enabled
SELECT tablename, rowsecurity FROM pg_tables WHERE tablename IN ('boards','workspace_members','workspaces');  -- rowsecurity must be true for all
```

- [ ] **Step 3: Build final check**

```bash
npx tsc --noEmit && npm run build
```
Expected: both exit 0.

- [ ] **Step 4: Deploy**

```bash
vercel --prod
```

- [ ] **Step 3: Production smoke test**

On the production URL:
- [ ] `/login` loads
- [ ] Sign in works
- [ ] Canvas loads boards filtered by workspace
- [ ] `/share/<token>` works without login
- [ ] Sign out redirects to `/login`

- [ ] **Step 4: Tag the release**

```bash
git tag v0.2.0-auth
git push origin feat/supabase-multi-boards --tags
```

---

## Summary

After this plan, MorphBoard will have:
- **Auth:** Email + password login, protected canvas route
- **Multi-tenant:** All data isolated by workspace via RLS
- **Invite flow:** Morph provisions invites via Supabase Dashboard; users accept via `/accept-invite`
- **Public sharing:** `/share/:token` read-only canvas for clients
- **Role gating:** Viewers see read-only canvas, editors/admins can edit
- **Production deployed** with auth active
