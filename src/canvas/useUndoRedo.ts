// src/canvas/useUndoRedo.ts
import { useCallback, useEffect, useRef } from 'react'
import type { Node, Edge } from '@xyflow/react'

const MAX_HISTORY = 30

export function useUndoRedo(
  nodes: Node[], edges: Edge[],
  setNodes: (nds: Node[] | ((nds: Node[]) => Node[])) => void,
  setEdges: (eds: Edge[] | ((eds: Edge[]) => Edge[])) => void,
  isFirstRender: React.MutableRefObject<boolean>
) {
  const stack   = useRef<{ nodes: Node[]; edges: Edge[] }[]>([])
  const pointer = useRef(-1)
  const skip    = useRef(false)
  const timer   = useRef<ReturnType<typeof setTimeout>>()

  // Push snapshot after 400ms of inactivity
  useEffect(() => {
    if (isFirstRender.current) return
    if (skip.current) { skip.current = false; return }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      // Truncate forward history on new change
      stack.current = stack.current.slice(0, pointer.current + 1)
      stack.current.push({ nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) })
      if (stack.current.length > MAX_HISTORY) stack.current.shift()
      pointer.current = stack.current.length - 1
    }, 400)
  }, [nodes, edges])

  const undo = useCallback(() => {
    if (pointer.current <= 0) return
    pointer.current -= 1
    const s = stack.current[pointer.current]
    if (!s) return
    skip.current = true
    setNodes(s.nodes)
    setEdges(s.edges)
  }, [setNodes, setEdges])

  const redo = useCallback(() => {
    if (pointer.current >= stack.current.length - 1) return
    pointer.current += 1
    const s = stack.current[pointer.current]
    if (!s) return
    skip.current = true
    setNodes(s.nodes)
    setEdges(s.edges)
  }, [setNodes, setEdges])

  const pushNow = useCallback(() => {
    stack.current = stack.current.slice(0, pointer.current + 1)
    stack.current.push({ nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) })
    if (stack.current.length > MAX_HISTORY) stack.current.shift()
    pointer.current = stack.current.length - 1
  }, [nodes, edges])

  return { undo, redo, pushNow }
}
