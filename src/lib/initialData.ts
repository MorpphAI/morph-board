import { type Node, type Edge, MarkerType } from '@xyflow/react'

// ─── Layout ───────────────────────────────────────────────────────────────────
const LANE_X = -320
const LANE_WIDTH = 2100

const STEP_X_START = 80
const STEP_X_GAP = 260

const LANE_STEPS_Y = 0
const LANE_TP_Y = 190
const LANE_EM_Y = 350
const LANE_IN_Y = 510

const NODE_STEP_Y = LANE_STEPS_Y + 26
const NODE_TP_Y = LANE_TP_Y + 20
const NODE_EM_Y = LANE_EM_Y + 24
const NODE_IN_Y = LANE_IN_Y + 18

// ─── Lane definitions ─────────────────────────────────────────────────────────
export const LANE_DEFS = [
  { id: 'lane-steps', label: 'Etapas',      color: '#5B6EF5', y: LANE_STEPS_Y, height: 190 },
  { id: 'lane-tp',    label: 'Touchpoints', color: '#0ea5e9', y: LANE_TP_Y,    height: 160 },
  { id: 'lane-em',    label: 'Emoção',       color: '#f59e0b', y: LANE_EM_Y,    height: 160 },
  { id: 'lane-in',    label: 'Insights',    color: '#10b981', y: LANE_IN_Y,    height: 190 },
]

// ─── Journey content ─────────────────────────────────────────────────────────
const STEPS = [
  { id: 's1', title: 'Primeiro Contato', description: 'Cliente descobre o escritório', icon: 'Handshake' },
  { id: 's2', title: 'Proposta',         description: 'Apresentação de serviços e valores', icon: 'ClipboardList' },
  { id: 's3', title: 'Documentação',     description: 'Envio e validação de documentos', icon: 'FolderOpen' },
  { id: 's4', title: 'Contrato',         description: 'Aprovação e assinatura digital', icon: 'PenLine' },
  { id: 's5', title: 'Onboarding',       description: 'Configuração dos sistemas', icon: 'Settings' },
  { id: 's6', title: 'Ativo',            description: 'Cliente usando os serviços', icon: 'PartyPopper' },
]

const TOUCHPOINTS = [
  { id: 't1', label: 'WhatsApp',       iconName: 'MessageCircle', color: '#25D366' },
  { id: 't2', label: 'E-mail',         iconName: 'Mail',          color: '#0ea5e9' },
  { id: 't3', label: 'Portal Web',     iconName: 'Globe',         color: '#8b5cf6' },
  { id: 't4', label: 'DocuSign',       iconName: 'PenLine',       color: '#f59e0b' },
  { id: 't5', label: 'Reunião Online', iconName: 'Video',         color: '#ef4444' },
  { id: 't6', label: 'E-mail',         iconName: 'Mail',          color: '#0ea5e9' },
]

const EMOTIONS = [
  { id: 'e1', iconName: 'Meh',        label: 'Curioso',    value: 3 },
  { id: 'e2', iconName: 'HelpCircle', label: 'Em dúvida',  value: 2 },
  { id: 'e3', iconName: 'Frown',      label: 'Frustrado',  value: 1 },
  { id: 'e4', iconName: 'Smile',      label: 'Aliviado',   value: 4 },
  { id: 'e5', iconName: 'Laugh',      label: 'Animado',    value: 4 },
  { id: 'e6', iconName: 'Heart',      label: 'Satisfeito', value: 5 },
]

// Post-it style colors
const INSIGHTS = [
  { id: 'i1', idx: 0, text: 'Resposta lenta nos primeiros dias gera desistência', color: '#fef08a' },
  { id: 'i2', idx: 2, text: 'Portal complexo dificulta envio de documentos', color: '#fda4af' },
  { id: 'i3', idx: 3, text: 'Assinatura digital aumenta confiança no processo', color: '#bbf7d0' },
]

// ─── Nodes ────────────────────────────────────────────────────────────────────
export const initialNodes: Node[] = [
  // Lane backgrounds
  ...LANE_DEFS.map((lane) => ({
    id: lane.id,
    type: 'lane',
    position: { x: LANE_X, y: lane.y },
    style: { width: LANE_WIDTH, height: lane.height },
    data: { label: lane.label, color: lane.color },
    draggable: false,
    selectable: false,
    connectable: false,
    deletable: false,
    focusable: false,
    zIndex: -1,
  })),

  // Steps
  ...STEPS.map((step, i) => ({
    id: step.id,
    type: 'step',
    position: { x: STEP_X_START + i * STEP_X_GAP, y: NODE_STEP_Y },
    data: { title: step.title, description: step.description, icon: step.icon },
    zIndex: 1,
  })),

  // Touchpoints
  ...TOUCHPOINTS.map((tp, i) => ({
    id: tp.id,
    type: 'touchpoint',
    position: { x: STEP_X_START + 30 + i * STEP_X_GAP, y: NODE_TP_Y },
    data: { label: tp.label, iconName: tp.iconName, color: tp.color },
    zIndex: 1,
  })),

  // Emotions
  ...EMOTIONS.map((em, i) => ({
    id: em.id,
    type: 'emotion',
    position: { x: STEP_X_START + 55 + i * STEP_X_GAP, y: NODE_EM_Y },
    data: { iconName: em.iconName, label: em.label, value: em.value },
    zIndex: 1,
  })),

  // Post-it sticky notes
  ...INSIGHTS.map((insight) => ({
    id: insight.id,
    type: 'sticky',
    position: { x: STEP_X_START + 15 + insight.idx * STEP_X_GAP, y: NODE_IN_Y },
    style: { width: 155, height: 155 },
    data: { text: insight.text, color: insight.color },
    zIndex: 1,
  })),
]

// ─── Edges ────────────────────────────────────────────────────────────────────
const MK = (color: string) => ({ type: MarkerType.ArrowClosed, width: 14, height: 14, color })

function edge(
  id: string,
  source: string,
  target: string,
  color: string,
  lineStyle: 'solid' | 'dashed' | 'dotted' = 'solid',
  strokeWidth = 1.5,
  animated = false
): Edge {
  return {
    id,
    source,
    target,
    type: 'editable',
    markerEnd: MK(color),
    reconnectable: true,
    data: { edgeType: 'smoothstep', lineStyle, color, strokeWidth, animated },
  }
}

export const initialEdges: Edge[] = [
  // Steps connected (animated, solid, thicker)
  edge('es1-s2', 's1', 's2', '#5B6EF5', 'solid', 2, true),
  edge('es2-s3', 's2', 's3', '#5B6EF5', 'solid', 2, true),
  edge('es3-s4', 's3', 's4', '#5B6EF5', 'solid', 2, true),
  edge('es4-s5', 's4', 's5', '#5B6EF5', 'solid', 2, true),
  edge('es5-s6', 's5', 's6', '#5B6EF5', 'solid', 2, true),

  // Step → Touchpoint (dashed, subtle)
  edge('es1-t1', 's1', 't1', '#cbd5e1', 'dashed', 1.2),
  edge('es2-t2', 's2', 't2', '#cbd5e1', 'dashed', 1.2),
  edge('es3-t3', 's3', 't3', '#cbd5e1', 'dashed', 1.2),
  edge('es4-t4', 's4', 't4', '#cbd5e1', 'dashed', 1.2),
  edge('es5-t5', 's5', 't5', '#cbd5e1', 'dashed', 1.2),
  edge('es6-t6', 's6', 't6', '#cbd5e1', 'dashed', 1.2),
]
