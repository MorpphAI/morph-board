import { type Node, type Edge, MarkerType } from '@xyflow/react'

// ─── Shared helpers ───────────────────────────────────────────────────────────
const MK = (color: string) => ({ type: MarkerType.ArrowClosed, width: 14, height: 14, color })

function edge(
  id: string, source: string, target: string, color: string,
  lineStyle: 'solid' | 'dashed' | 'dotted' = 'solid',
  strokeWidth = 1.5, animated = false
): Edge {
  return {
    id, source, target, type: 'editable',
    markerEnd: MK(color), reconnectable: true,
    data: { edgeType: 'smoothstep', lineStyle, color, strokeWidth, animated },
  }
}

const LANE_X = -320
const LANE_WIDTH = 2100

function laneNode(id: string, label: string, color: string, y: number, height: number): Node {
  return {
    id, type: 'lane',
    position: { x: LANE_X, y },
    style: { width: LANE_WIDTH, height },
    data: { label, color },
    draggable: false, selectable: false, connectable: false, deletable: false,
    focusable: false, zIndex: -1,
  }
}

// ─── Template: Blank ──────────────────────────────────────────────────────────
export const TEMPLATE_BLANK = { nodes: [] as Node[], edges: [] as Edge[] }

// ─── Template: Funil de Vendas ────────────────────────────────────────────────
const FV_GAP = 260
const FV_X = 80

export const TEMPLATE_FUNIL: { nodes: Node[]; edges: Edge[] } = {
  nodes: [
    laneNode('lane-steps', 'Etapas',      '#5B6EF5', 0,   190),
    laneNode('lane-tp',    'Touchpoints', '#0ea5e9', 190, 160),
    laneNode('lane-em',    'Emoção',      '#f59e0b', 350, 160),

    // Steps
    { id: 'fv-s1', type: 'step', position: { x: FV_X + 0 * FV_GAP, y: 26 }, zIndex: 1,
      data: { title: 'Descoberta', description: 'Lead encontra a empresa', icon: 'Search' } },
    { id: 'fv-s2', type: 'step', position: { x: FV_X + 1 * FV_GAP, y: 26 }, zIndex: 1,
      data: { title: 'Interesse', description: 'Lead demonstra interesse', icon: 'Star' } },
    { id: 'fv-s3', type: 'step', position: { x: FV_X + 2 * FV_GAP, y: 26 }, zIndex: 1,
      data: { title: 'Avaliação', description: 'Comparação com concorrentes', icon: 'Scale' } },
    { id: 'fv-s4', type: 'step', position: { x: FV_X + 3 * FV_GAP, y: 26 }, zIndex: 1,
      data: { title: 'Decisão', description: 'Lead decide pela compra', icon: 'CheckCircle' } },
    { id: 'fv-s5', type: 'step', position: { x: FV_X + 4 * FV_GAP, y: 26 }, zIndex: 1,
      data: { title: 'Compra', description: 'Fechamento do negócio', icon: 'ShoppingCart' } },

    // Touchpoints
    { id: 'fv-t1', type: 'touchpoint', position: { x: FV_X + 30 + 0 * FV_GAP, y: 210 }, zIndex: 1,
      data: { label: 'Google Ads', iconName: 'Globe', color: '#f59e0b' } },
    { id: 'fv-t2', type: 'touchpoint', position: { x: FV_X + 30 + 1 * FV_GAP, y: 210 }, zIndex: 1,
      data: { label: 'Landing Page', iconName: 'Monitor', color: '#5B6EF5' } },
    { id: 'fv-t3', type: 'touchpoint', position: { x: FV_X + 30 + 2 * FV_GAP, y: 210 }, zIndex: 1,
      data: { label: 'Demo Call', iconName: 'Video', color: '#0ea5e9' } },
    { id: 'fv-t4', type: 'touchpoint', position: { x: FV_X + 30 + 3 * FV_GAP, y: 210 }, zIndex: 1,
      data: { label: 'Proposta', iconName: 'FileText', color: '#8b5cf6' } },
    { id: 'fv-t5', type: 'touchpoint', position: { x: FV_X + 30 + 4 * FV_GAP, y: 210 }, zIndex: 1,
      data: { label: 'Contrato', iconName: 'PenLine', color: '#10b981' } },

    // Emotions
    { id: 'fv-e1', type: 'emotion', position: { x: FV_X + 55 + 0 * FV_GAP, y: 374 }, zIndex: 1,
      data: { iconName: 'Meh', label: 'Neutro', value: 3 } },
    { id: 'fv-e2', type: 'emotion', position: { x: FV_X + 55 + 1 * FV_GAP, y: 374 }, zIndex: 1,
      data: { iconName: 'Smile', label: 'Curioso', value: 4 } },
    { id: 'fv-e3', type: 'emotion', position: { x: FV_X + 55 + 2 * FV_GAP, y: 374 }, zIndex: 1,
      data: { iconName: 'HelpCircle', label: 'Indeciso', value: 2 } },
    { id: 'fv-e4', type: 'emotion', position: { x: FV_X + 55 + 3 * FV_GAP, y: 374 }, zIndex: 1,
      data: { iconName: 'Laugh', label: 'Animado', value: 4 } },
    { id: 'fv-e5', type: 'emotion', position: { x: FV_X + 55 + 4 * FV_GAP, y: 374 }, zIndex: 1,
      data: { iconName: 'Heart', label: 'Satisfeito', value: 5 } },
  ],
  edges: [
    edge('fv-s1-s2', 'fv-s1', 'fv-s2', '#5B6EF5', 'solid', 2, true),
    edge('fv-s2-s3', 'fv-s2', 'fv-s3', '#5B6EF5', 'solid', 2, true),
    edge('fv-s3-s4', 'fv-s3', 'fv-s4', '#5B6EF5', 'solid', 2, true),
    edge('fv-s4-s5', 'fv-s4', 'fv-s5', '#5B6EF5', 'solid', 2, true),
    edge('fv-s1-t1', 'fv-s1', 'fv-t1', '#cbd5e1', 'dashed', 1.2),
    edge('fv-s2-t2', 'fv-s2', 'fv-t2', '#cbd5e1', 'dashed', 1.2),
    edge('fv-s3-t3', 'fv-s3', 'fv-t3', '#cbd5e1', 'dashed', 1.2),
    edge('fv-s4-t4', 'fv-s4', 'fv-t4', '#cbd5e1', 'dashed', 1.2),
    edge('fv-s5-t5', 'fv-s5', 'fv-t5', '#cbd5e1', 'dashed', 1.2),
  ],
}

// ─── Template: Suporte ao Cliente ─────────────────────────────────────────────
const SC_GAP = 260
const SC_X = 80

export const TEMPLATE_SUPORTE: { nodes: Node[]; edges: Edge[] } = {
  nodes: [
    laneNode('lane-steps', 'Etapas',      '#5B6EF5', 0,   190),
    laneNode('lane-tp',    'Touchpoints', '#0ea5e9', 190, 160),
    laneNode('lane-em',    'Emoção',      '#f59e0b', 350, 160),

    // Steps
    { id: 'sc-s1', type: 'step', position: { x: SC_X + 0 * SC_GAP, y: 26 }, zIndex: 1,
      data: { title: 'Contato', description: 'Cliente abre chamado ou entra em contato', icon: 'Phone' } },
    { id: 'sc-s2', type: 'step', position: { x: SC_X + 1 * SC_GAP, y: 26 }, zIndex: 1,
      data: { title: 'Triagem', description: 'Categorização e priorização do problema', icon: 'ListFilter' } },
    { id: 'sc-s3', type: 'step', position: { x: SC_X + 2 * SC_GAP, y: 26 }, zIndex: 1,
      data: { title: 'Análise', description: 'Investigação da causa raiz', icon: 'Search' } },
    { id: 'sc-s4', type: 'step', position: { x: SC_X + 3 * SC_GAP, y: 26 }, zIndex: 1,
      data: { title: 'Resolução', description: 'Aplicação da solução', icon: 'Wrench' } },
    { id: 'sc-s5', type: 'step', position: { x: SC_X + 4 * SC_GAP, y: 26 }, zIndex: 1,
      data: { title: 'Feedback', description: 'Avaliação do atendimento', icon: 'ThumbsUp' } },

    // Touchpoints
    { id: 'sc-t1', type: 'touchpoint', position: { x: SC_X + 30 + 0 * SC_GAP, y: 210 }, zIndex: 1,
      data: { label: 'WhatsApp', iconName: 'MessageCircle', color: '#25D366' } },
    { id: 'sc-t2', type: 'touchpoint', position: { x: SC_X + 30 + 1 * SC_GAP, y: 210 }, zIndex: 1,
      data: { label: 'Portal', iconName: 'Monitor', color: '#5B6EF5' } },
    { id: 'sc-t3', type: 'touchpoint', position: { x: SC_X + 30 + 2 * SC_GAP, y: 210 }, zIndex: 1,
      data: { label: 'E-mail', iconName: 'Mail', color: '#0ea5e9' } },
    { id: 'sc-t4', type: 'touchpoint', position: { x: SC_X + 30 + 3 * SC_GAP, y: 210 }, zIndex: 1,
      data: { label: 'Reunião', iconName: 'Video', color: '#ef4444' } },
    { id: 'sc-t5', type: 'touchpoint', position: { x: SC_X + 30 + 4 * SC_GAP, y: 210 }, zIndex: 1,
      data: { label: 'CSAT', iconName: 'Star', color: '#f59e0b' } },

    // Emotions
    { id: 'sc-e1', type: 'emotion', position: { x: SC_X + 55 + 0 * SC_GAP, y: 374 }, zIndex: 1,
      data: { iconName: 'Frown', label: 'Frustrado', value: 1 } },
    { id: 'sc-e2', type: 'emotion', position: { x: SC_X + 55 + 1 * SC_GAP, y: 374 }, zIndex: 1,
      data: { iconName: 'Meh', label: 'Ansioso', value: 2 } },
    { id: 'sc-e3', type: 'emotion', position: { x: SC_X + 55 + 2 * SC_GAP, y: 374 }, zIndex: 1,
      data: { iconName: 'HelpCircle', label: 'Na espera', value: 2 } },
    { id: 'sc-e4', type: 'emotion', position: { x: SC_X + 55 + 3 * SC_GAP, y: 374 }, zIndex: 1,
      data: { iconName: 'Smile', label: 'Aliviado', value: 4 } },
    { id: 'sc-e5', type: 'emotion', position: { x: SC_X + 55 + 4 * SC_GAP, y: 374 }, zIndex: 1,
      data: { iconName: 'Heart', label: 'Satisfeito', value: 5 } },
  ],
  edges: [
    edge('sc-s1-s2', 'sc-s1', 'sc-s2', '#5B6EF5', 'solid', 2, true),
    edge('sc-s2-s3', 'sc-s2', 'sc-s3', '#5B6EF5', 'solid', 2, true),
    edge('sc-s3-s4', 'sc-s3', 'sc-s4', '#5B6EF5', 'solid', 2, true),
    edge('sc-s4-s5', 'sc-s4', 'sc-s5', '#5B6EF5', 'solid', 2, true),
    edge('sc-s1-t1', 'sc-s1', 'sc-t1', '#cbd5e1', 'dashed', 1.2),
    edge('sc-s2-t2', 'sc-s2', 'sc-t2', '#cbd5e1', 'dashed', 1.2),
    edge('sc-s3-t3', 'sc-s3', 'sc-t3', '#cbd5e1', 'dashed', 1.2),
    edge('sc-s4-t4', 'sc-s4', 'sc-t4', '#cbd5e1', 'dashed', 1.2),
    edge('sc-s5-t5', 'sc-s5', 'sc-t5', '#cbd5e1', 'dashed', 1.2),
  ],
}

// ─── Template registry ────────────────────────────────────────────────────────
export type TemplateId = 'onboarding' | 'funil' | 'suporte' | 'blank'

export const TEMPLATES: {
  id: TemplateId
  name: string
  description: string
  iconName: string   // Lucide icon name
  color: string
}[] = [
  { id: 'onboarding', name: 'Onboarding Contábil', description: 'Jornada completa de onboarding de clientes contábeis', iconName: 'Building2',   color: '#5B6EF5' },
  { id: 'funil',      name: 'Funil de Vendas',     description: 'Da descoberta ao fechamento do negócio',             iconName: 'TrendingUp',  color: '#0ea5e9' },
  { id: 'suporte',    name: 'Suporte ao Cliente',  description: 'Do contato à resolução e feedback',                 iconName: 'Headphones',  color: '#10b981' },
  { id: 'blank',      name: 'Em branco',           description: 'Canvas vazio para começar do zero',                 iconName: 'Plus',        color: '#94a3b8' },
]
