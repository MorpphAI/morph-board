import { createClient } from '@supabase/supabase-js'
import type { Node, Edge } from '@xyflow/react'

const SUPABASE_URL = 'https://zjoldhgbdumolclmszzl.supabase.co'
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpqb2xkaGdiZHVtb2xjbG1zenpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4MTQ3OTEsImV4cCI6MjA4ODM5MDc5MX0.9tZle3wWOVBl3Fpp8nuulEAk4rbXxbAHpJfpD9Dslp8'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

export type Board = {
  id: string
  name: string
  nodes: Node[]
  edges: Edge[]
  created_at: string
  updated_at: string
}

const STORAGE_KEY = 'morph_board_id'

/** List all boards ordered by most recently updated. */
export async function listBoards(): Promise<Board[]> {
  const { data, error } = await supabase
    .from('boards')
    .select('id, name, created_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(20)
  if (error) throw error
  return (data ?? []) as Board[]
}

/** Load existing board by id, or create a fresh one with the provided seed data. */
export async function loadOrCreateBoard(
  seedNodes: Node[],
  seedEdges: Edge[]
): Promise<Board> {
  const storedId = localStorage.getItem(STORAGE_KEY)

  if (storedId) {
    const { data, error } = await supabase
      .from('boards')
      .select('*')
      .eq('id', storedId)
      .single()

    if (!error && data) return data as Board
    // Stored id is stale — fall through to create
    localStorage.removeItem(STORAGE_KEY)
  }

  const { data, error } = await supabase
    .from('boards')
    .insert({ name: 'Jornada de Onboarding', nodes: seedNodes, edges: seedEdges })
    .select()
    .single()

  if (error) throw error
  localStorage.setItem(STORAGE_KEY, data.id)
  return data as Board
}

/** Load a specific board by id. */
export async function loadBoard(id: string): Promise<Board | null> {
  const { data, error } = await supabase
    .from('boards')
    .select('*')
    .eq('id', id)
    .single()
  if (error) return null
  return data as Board
}

/** Create a new board. */
export async function createBoard(name: string, nodes: Node[], edges: Edge[]): Promise<Board> {
  const { data, error } = await supabase
    .from('boards')
    .insert({ name, nodes, edges })
    .select()
    .single()
  if (error) throw error
  localStorage.setItem(STORAGE_KEY, data.id)
  return data as Board
}

/** Persist current nodes + edges. */
export async function saveBoard(
  id: string,
  nodes: Node[],
  edges: Edge[]
): Promise<void> {
  const { error } = await supabase
    .from('boards')
    .update({ nodes, edges })
    .eq('id', id)
  if (error) throw error
}

/** Rename the board. */
export async function renameBoard(id: string, name: string): Promise<void> {
  const { error } = await supabase
    .from('boards')
    .update({ name })
    .eq('id', id)
  if (error) throw error
}

/** Delete a board. */
export async function deleteBoard(id: string): Promise<void> {
  const { error } = await supabase
    .from('boards')
    .delete()
    .eq('id', id)
  if (error) throw error
  if (localStorage.getItem(STORAGE_KEY) === id) {
    localStorage.removeItem(STORAGE_KEY)
  }
}
