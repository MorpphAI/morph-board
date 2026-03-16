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
- **Undo / Redo** — Ctrl+Z / Ctrl+Shift+Z

### Tipos de nó
| Nó | Descrição |
|---|---|
| **Etapa** | Card de jornada com ícone Lucide, título, descrição Markdown, checklist, anexos, comentários e **badge de status** (Em andamento / Concluído / Bloqueado) |
| **Canal (Touchpoint)** | Ícone de canal (WhatsApp, E-mail, Portal, etc.) com seletor de 25 ícones e 10 cores |
| **Emoção** | Ícone Lucide circular com intensidade (1–5) e rótulo editável |
| **Post-it** | Sticky note redimensionável com 11 cores |
| **Forma** | Retângulo, círculo, losango e hexágono redimensionáveis |
| **Texto** | Caixa de texto livre com edição inline |
| **Seta** | Seta SVG direcional (4 direções) |

### Conexões
- Handles em todas as 4 laterais de cada nó com **área de clique expandida** (32×32 px)
- `ConnectionMode.Loose` — qualquer handle conecta a qualquer outro
- **Reconexão** de setas por drag nas pontas
- Toolbar flutuante ao selecionar uma seta: tipo (reta/curva/suave), estilo (sólida/tracejada/pontilhada), 8 cores, 3 espessuras, deletar
- **Quick Connect** — arraste uma seta para o canvas vazio e escolha o novo nó no menu de contexto

### Modal de Etapa (estilo Trello)
- Título editável
- **Status**: Em andamento · Concluído · Bloqueado (com badge visual no card)
- Seletor de ícone Lucide (6 categorias)
- Descrição com Markdown (preview + edição)
- Checklist com barra de progresso
- Anexos (nome ou URL)
- Comentários da equipe com avatar e timestamp

### Toolbar de Alinhamento
Aparece automaticamente quando **2 ou mais nós** estão selecionados:
- Alinhar: esquerda / centro horizontal / direita / topo / centro vertical / baixo
- Distribuir: espaçamento horizontal / vertical uniforme

### Busca no Canvas (Ctrl+F)
- Barra inline no topo do canvas
- Dimming de todos os nós que não contêm o texto buscado (opacidade 0.15)
- Escape fecha a busca e restaura visibilidade

### Modo Apresentação (F)
- Oculta header, Dock e controles do canvas
- Botão de saída no canto superior direito
- Toast de confirmação exibe `Esc para sair` ao entrar no modo
- Ideal para apresentações ao cliente

### Context Menu (botão direito)
- No canvas vazio: adicionar qualquer tipo de nó na posição do cursor
- No nó: duplicar / deletar

### Exportar e Compartilhar
- **PNG** — exporta o canvas como imagem (via html-to-image)
- **JSON** — baixa o estado completo do board
- **Copiar link** — copia a URL para a área de transferência

### Configurações do Quadro
- Editar nome e descrição do board
- Selecionar nível de acesso (Privado / Time / Público)

### Multi-boards com Supabase
- **Auto-save** com debounce de 1,5s — status visível no header ("Salvando…" / "Salvo")
- **Erro de save** exibe toast persistente com botão "Tentar novamente"
- **Múltiplos boards** — criar, renomear, trocar e deletar via dropdown no header
- **Templates** prontos ao criar um novo board:
  - Onboarding Contábil
  - Funil de Vendas
  - Suporte ao Cliente
  - Em branco

## Atalhos de Teclado

### Edição
| Tecla | Ação |
|---|---|
| `Ctrl+Z` | Desfazer (inclui mudanças do modal de etapa) |
| `Ctrl+Shift+Z` / `Ctrl+Y` | Refazer |
| `Ctrl+A` | Selecionar tudo |
| `Ctrl+C` | Copiar seleção |
| `Ctrl+X` | Recortar seleção |
| `Ctrl+V` | Colar |
| `Ctrl+D` | Duplicar seleção |
| `Ctrl+Shift+A` | Auto-organizar nodes |
| `Delete` / `Backspace` | Deletar seleção |

### Navegação
| Tecla | Ação |
|---|---|
| `Ctrl+F` | Buscar no canvas |
| `F` | Modo Apresentação (pressione `Esc` para sair) |
| `Z` | Zoom para seleção / fit all |
| `Escape` | Fechar busca / menus |

### Adicionar nodes (tecla única)
| Tecla | Node |
|---|---|
| `E` | Etapa |
| `T` | Canal (Touchpoint) |
| `M` | Emoção |
| `P` | Post-it |
| `L` | Faixa (Lane) |
| `R` | Retângulo |
| `C` | Círculo |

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
| Export | html-to-image |

## Estrutura

```
src/
  components/
    LaneNode.tsx        # Swim lane de fundo (não interativo)
    StepNode.tsx        # Card de etapa com status badge
    StepModal.tsx       # Modal Trello-style (status, checklist, comentários, anexos)
    EmotionNode.tsx     # Nó de emoção com ícone Lucide
    TouchpointNode.tsx  # Nó de canal com picker de ícone e cor
    StickyNode.tsx      # Post-it redimensionável
    ShapeNode.tsx       # Formas geométricas
    TextNode.tsx        # Caixa de texto livre
    ArrowNode.tsx       # Seta direcional
    EditableEdge.tsx    # Seta editável com toolbar flutuante
    AlignmentBar.tsx    # Toolbar de alinhamento (2+ nodes selecionados)
    ContextMenu.tsx     # Menu de contexto (botão direito)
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
