// src/lib/globalRefs.ts
// Global ref so StepModal can push a history snapshot on close (undo fix).
// Documented pattern — must remain a module-level singleton.
export const _pushSnapshotRef: { current: () => void } = { current: () => {} }
