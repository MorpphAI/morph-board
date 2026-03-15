# MorphBoard

Canvas visual para mapeamento de jornadas de usuário — desenvolvido pela [Morph](https://morphia.com.br), consultoria de IA para o setor contábil.

## O que é

MorphBoard é uma ferramenta SaaS estilo Miro focada em criar **jornadas de usuário** em sessões de discovery com clientes. Permite mapear etapas, canais de contato, emoções e insights em um canvas colaborativo com persistência em nuvem.

## Funcionalidades

### Canvas
- **Swim lanes** — trilhas de fundo configuráveis (Etapas, Touchpoints, Emoção, Insights)
- **Pan e zoom** livres com scroll e drag
- **Snap to grid** 8px para alinhamento preciso
- **Minimap** retrátil (botão no canto inferior esquerdo)

### Tipos de nó
| Nó | Descrição |
|---|---|
| **Etapa** | Card de jornada com ícone Lucide, título, descrição Markdown, checklist, anexos e comentários |
| **Canal (Touchpoint)** | Ícone de canal (WhatsApp, E-mail, Portal, etc.) com seletor de 25 ícones e 10 cores |
| **Emoção** | Ícone Lucide circular com intensidade (1–5) e rótulo editável |
| **Post-it** | Sticky note redimensionável com 11 cores |
| **Forma** | Retângulo, círculo, losango e hexágono redimensionáveis |
| **Texto** | Caixa de texto livre com edição inline |
| **Seta** | Seta SVG direcional (4 direções) |

### Conexões
- Handles em todas as 4 laterais de cada nó
- `ConnectionMode.Loose` — qualquer handle conecta a qualquer outro
- **Reconexão** de setas por drag nas pontas
- Toolbar flutuante ao selecionar uma seta: tipo (reta/curva/suave), estilo (sólida/tracejada/pontilhada), 8 cores, 3 espessuras, deletar

### Modal de Etapa (estilo Trello)
- Título editável
- Seletor de ícone Lucide (6 categorias)
- Descrição com Markdown (preview + edição)
- Checklist com barra de progresso
- Anexos (nome ou URL)
- Comentários da equipe com avatar e timestamp

### Multi-boards com Supabase
- **Auto-save** com debounce de 1,5s — status visível no header ("Salvando…" / "Salvo")
- **Múltiplos boards** — criar, renomear, trocar e deletar via dropdown no header
- **Templates** prontos ao criar um novo board:
  - Onboarding Contábil
  - Funil de Vendas
  - Suporte ao Cliente
  - Em branco

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Estilo | Tailwind CSS v3 |
| Canvas | @xyflow/react v12 (React Flow) |
| Backend | Supabase (PostgreSQL + RLS) |
| Ícones | lucide-react |
| Markdown | marked |

## Estrutura

```
src/
  components/
    LaneNode.tsx        # Swim lane de fundo (não interativo)
    StepNode.tsx        # Card de etapa
    StepModal.tsx       # Modal Trello-style (checklist, comentários, anexos)
    EmotionNode.tsx     # Nó de emoção com ícone Lucide
    TouchpointNode.tsx  # Nó de canal com picker de ícone e cor
    StickyNode.tsx      # Post-it redimensionável
    ShapeNode.tsx       # Formas geométricas
    TextNode.tsx        # Caixa de texto livre
    ArrowNode.tsx       # Seta direcional
    EditableEdge.tsx    # Seta editável com toolbar flutuante
    Dock.tsx            # Toolbar inferior flutuante
    ColorPicker.tsx     # Seletor de cor inline
  lib/
    supabase.ts         # Cliente + funções CRUD de boards
    initialData.ts      # Board demo: Jornada de Onboarding Contábil
    templates.ts        # Templates: Funil de Vendas, Suporte ao Cliente
    icons.ts            # Registro de ícones Lucide por nome
  App.tsx               # Canvas principal + Header + multi-board
```

## Desenvolvimento local

```bash
npm install
npm run dev
```

Requer Node.js 18+.

## Variáveis de ambiente

As credenciais do Supabase estão em `src/lib/supabase.ts`. Para produção, mova para variáveis de ambiente via `.env`:

```
VITE_SUPABASE_URL=https://<projeto>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

---

Desenvolvido por **Morph** · [morphia.com.br](https://morphia.com.br)
