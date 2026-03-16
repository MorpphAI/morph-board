# MorphBoard — CLAUDE.md

## 1. Resumo do Projeto

**MorphBoard** é um SaaS de discovery visual estilo Miro, focado em criar **jornadas de usuário** em sessões colaborativas com clientes. Desenvolvido pela Morph (morphia.com.br), consultoria de IA voltada ao setor contábil.

### Stack
| Camada | Tecnologia |
|--------|-----------|
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Estilo | Tailwind CSS v3 (sem shadcn) |
| Canvas | @xyflow/react v12 (React Flow) |
| Fonte | DM Sans (Google Fonts) |
| Paleta | `#5B6EF5` azul-roxo primário, `#0e1117` fundo, `#161b27` surface |

---

## 2. Estrutura do Projeto

```
src/
  components/
    LaneNode.tsx        # Swim lane de fundo (não interativo, zIndex -1)
    StepNode.tsx        # Card de etapa com ícone, título, descrição e status badge
    StepModal.tsx       # Modal Trello-style (status, checklist, comentários, anexos)
    EmotionNode.tsx     # Node de emoção com ícone Lucide (intensidade 1–5)
    TouchpointNode.tsx  # Node de canal com picker de ícone (25) e cor (10)
    StickyNode.tsx      # Post-it redimensionável (11 cores)
    ShapeNode.tsx       # Formas geométricas (retângulo, círculo, losango, hexágono)
    TextNode.tsx        # Caixa de texto livre com edição inline
    ArrowNode.tsx       # Seta SVG direcional (4 direções)
    EditableEdge.tsx    # Aresta editável com toolbar flutuante
    AlignmentBar.tsx    # Toolbar de alinhamento (visível com 2+ nodes selecionados)
    ContextMenu.tsx     # Menu de contexto (botão direito no canvas/node)
    Dock.tsx            # Toolbar inferior flutuante para adicionar nodes
    ColorPicker.tsx     # Seletor de cor inline reutilizável
  lib/
    supabase.ts         # Cliente Supabase + funções CRUD de boards
    initialData.ts      # Board demo: Jornada de Onboarding Contábil
    templates.ts        # Templates prontos: Funil de Vendas, Suporte ao Cliente
    icons.ts            # Registro de ícones Lucide por nome (string → Component)
  App.tsx               # Canvas principal: Header + ReactFlowProvider + FlowCanvas
  main.tsx              # Entry point
  index.css             # Global styles + React Flow overrides + handle hit area
```

### Node Types registrados em `App.tsx`
```ts
const nodeTypes: NodeTypes = {
  step, emotion, touchpoint, sticky, lane, shape, text, arrow
}
```

### Componentes inline em `App.tsx`
- `Header` — barra superior: multi-board dropdown, auto-save status, configurações, share
- `BoardSettingsModal` — modal de nome/descrição/acesso do board
- `ShareDropdown` — dropdown export PNG / JSON / copiar link
- `QuickConnectMenu` — menu de contexto ao soltar uma aresta no canvas vazio
- `ShortcutsTooltip` — painel de atalhos de teclado (`?`)

---

## 3. Convenções do Projeto

- **Sem `<form>` tags** — usar `onClick` / `onChange` diretamente
- **Novos nodes** sempre via `setNodes(nds => [...nds, newNode])` com `id: \`${type}-${Date.now()}\``
- **Posição de novos nodes**: usar `mousePosRef` para capturar última posição do mouse e converter via `screenToFlowPosition()` — nunca usar `window.innerWidth/2`
- **`nodeTypes` definido fora do componente** para evitar re-criação a cada render
- **Lane nodes**: `draggable: false`, `selectable: false`, `connectable: false`, `deletable: false`, `zIndex: -1`, `pointerEvents: none` no elemento raiz
- **Quick Connect**: padrão `connectedSuccessRef` — setar `false` em `onConnectStart`, `true` em `onConnect`, checar em `onConnectEnd` para abrir menu
- **Search sem afetar save**: `useMemo` computa `displayNodes` com `opacity` modificado a partir do estado `nodes` — passar ao ReactFlow em vez do estado direto
- **Export**: funções de export vivem em `FlowCanvas`; registradas via `onRegisterExport(json, png)` callback e armazenadas em refs no App root
- **Undo para modais**: `_pushSnapshotRef` (exportado de `App.tsx`) é um ref global que dispara snapshot imediato no history stack — qualquer modal deve chamar `_pushSnapshotRef.current()` antes de fechar para garantir que suas mudanças sejam capturadas pelo undo
- **Atalhos de tecla única** (`e`, `t`, `m`, `p`, `l`, `r`, `c`) adicionam nodes na última posição do mouse — não usar quando input/textarea está em foco (verificado com `target.tagName` check no handler)
- **Empty state**: mostrado quando `nodes.filter(n => n.type !== 'lane').length === 0` — componente com `pointerEvents: none` para não bloquear o canvas
- **Visual escuro obrigatório** em todos os componentes — paleta `#0e1117 / #161b27 / #1e2433 / #2a3347`
- **Compatível com padrão Lovable** — sem ejetar do Vite, sem CSS Modules
- **Node.js portable** em `%LOCALAPPDATA%\nodejs-portable\node-v22.14.0-win-x64` — usar esse path para rodar `npm` e `vite` se o node não estiver no PATH do shell
- **Eventos React Flow vs DOM**: usar `as never` cast nos handlers `onPaneContextMenu`, `onConnectStart`, `onConnectEnd` para contornar conflito de tipos React vs nativo

---

## 4. Skill de UI

Regras obrigatórias aplicadas a **todo** componente criado ou modificado neste projeto.

### 4.1 Design Tokens

**Tipografia**
```
xs       12px / lh 1.5   — labels, captions, badges
sm       13px / lh 1.5   — body secundário, tooltips
base     14px / lh 1.6   — body principal
md       16px / lh 1.5   — subtítulos
lg       20px / lh 1.3   — títulos de seção
xl       24px / lh 1.2   — page titles
2xl      32px / lh 1.15  — hero titles
display  56px / lh 1.1   — landing headlines
```

**Spacing** — base 8px (`4 8 12 16 24 32 48 64 96`)

**Line-height**
- Body / UI text: `1.5–1.6`
- Headings: `1.1–1.2`

**Fonte primária: DM Sans**
— NUNCA substituir por Inter, Roboto ou Arial como fonte primária.

---

### 4.2 Acessibilidade (WCAG 2.1 AA obrigatório)

| Regra | Requisito |
|-------|-----------|
| Contraste texto | mínimo **4.5:1** |
| Contraste UI (bordas, ícones) | mínimo **3:1** |
| Touch targets | **44×44px mínimo** em todos os elementos clicáveis |
| Labels | Todo `<input>`, `<select>`, `<textarea>` com `<label>` associado ou `aria-label` |
| Focus states | Sempre visíveis — `outline` ou `ring` com cor contrastante |
| `outline: none` | **Proibido** sem substituto visual equivalente |
| Elementos clicáveis | Sempre `<button>` ou `<a>` — **nunca `<div onClick>`** |
| Imagens | Sempre `alt` — `alt=""` se decorativa |
| Motion | Respeitar `prefers-reduced-motion` em toda animação |

---

### 4.3 Tailwind

```ts
// Sempre usar cn() para composição de classes
import { cn } from '@/lib/utils'  // ou implementar localmente

className={cn(
  'base-classes',
  condition && 'conditional-class',
  variant === 'primary' && 'primary-classes'
)}
```

**Proibido:**
```ts
// NUNCA — classes dinâmicas não são purgadas pelo Tailwind
className={`bg-${color}-500 text-${size}-lg`}

// NUNCA — use variantes explícitas
const variants = { primary: 'bg-morph text-white', ... }
```

**Obrigatório:**
- **Mobile-first** — base styles para mobile, `md:` / `lg:` para breakpoints maiores
- **Dark mode** via CSS variables (`--background`, `--foreground`, etc.), não via `dark:` class quando possível
- Tokens de cor do projeto mapeados no `tailwind.config.ts`:
  ```
  morph.DEFAULT  #5B6EF5
  canvas.900     #0e1117
  canvas.800     #161b27
  canvas.700     #1e2433
  canvas.600     #2a3347
  canvas.500     #374160
  ```

---

### 4.4 Animações

**Propriedades permitidas para animar:**
```css
/* OK */
transform, opacity
```

**Propriedades proibidas para animar:**
```css
/* NUNCA — causam layout thrash */
width, height, margin, padding, top, left, right, bottom
```

**Timings:**
- Button / hover feedback: `100–150ms`
- Modais / painéis deslizantes: `200–250ms`
- Transições de página: `300ms`

**Easing:**
- Entradas: `ease-out`
- Saídas: `ease-in`
- Interações de estado: `ease-in-out`

**prefers-reduced-motion:**
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

### 4.5 Anti-patterns Proibidos

| Anti-pattern | Motivo |
|-------------|--------|
| Gradiente roxo/colorido sobre fundo branco | Contraste imprevisível, inacessível |
| Mais de 3 font-weights por tela | Hierarquia visual fragmentada |
| Placeholder como substituto de label | Inacessível, desaparece ao digitar |
| Spinner genérico em lugar de skeleton | UX degradada — skeleton preserva layout |
| `z-index` arbitrários sem escala definida | Conflitos impossíveis de debugar |
| `!important` fora de overrides de third-party | Especificidade fora de controle |
| Cores hardcoded fora dos design tokens | Impossível manter consistência |
| `setTimeout` para aguardar DOM | Race condition — usar callbacks / refs |

---

### 4.6 Checklist Obrigatório — Antes de Entregar Qualquer Componente

```
[ ] Contraste de texto ≥ 4.5:1 verificado
[ ] Contraste de UI elements ≥ 3:1 verificado
[ ] Touch targets ≥ 44×44px em todos os elementos clicáveis
[ ] Focus states visíveis em todos os elementos interativos
[ ] Mobile-first — funciona em 375px sem scroll horizontal
[ ] Sem classes dinâmicas tipo bg-${x}-500
[ ] Animações apenas em transform/opacity
[ ] prefers-reduced-motion respeitado
[ ] Estado vazio (empty state) tratado
[ ] Estado de loading tratado (skeleton ou disabled, não spinner puro)
[ ] Sem <div onClick> — usar <button> ou <a>
[ ] Todo input com label visível ou aria-label
[ ] Sem outline:none sem substituto visual
```
