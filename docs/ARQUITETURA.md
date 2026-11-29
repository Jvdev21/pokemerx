# Arquitetura do PokéMERX

## Visão geral

Aplicação exclusivamente frontend em Next.js App Router, React e TypeScript strict. As rotas são renderizadas pelo Next.js; componentes interativos usam `use client`. Não há backend, banco de dados ou autenticação. Dados de Pokémon vêm somente da [PokéAPI REST](https://pokeapi.co/docs/v2). Preferências pessoais ficam no `localStorage` e não são enviadas à API.

| Caminho                 | Responsabilidade                                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| `src/app/`              | Rotas `/`, `/pokedex`, `/favorites`, `/arena`, `/profile`, `/about`; layout global e CSS |
| `src/components/`       | Estrutura comum e componentes básicos de interface                                       |
| `src/features/pokemon/` | Índice, filtros, paginação, cards, sprites, detalhes, descrição, evoluções e ataques     |
| `src/features/arena/`   | Preparação, dados necessários, motor de batalha puro e interface da Arena                |
| `src/features/profile/` | Preferências locais, equipe, progresso, avatar e insígnias                               |
| `src/services/`         | Cliente REST e query keys                                                                |
| `src/providers/`        | QueryClient compartilhado                                                                |
| `src/types/`            | Contratos da PokéAPI utilizados pela interface                                           |
| `src/constants/`        | URL base da API                                                                          |
| `tests/`                | Testes determinísticos, sem dependência da disponibilidade da API                        |

## Fluxo do catálogo

`poke-api.ts` centraliza o `fetch`, a validação de resposta, as URLs permitidas e os erros. `catalog-data.ts` carrega as listas leves de `/pokemon-species` e `/pokemon`, forma um índice ordenado por ID de espécie e resolve a variedade padrão quando necessário. `catalog-utils.ts` normaliza a busca, cruza os conjuntos de tipo e geração e pagina os resultados. A busca numérica é exata; a textual aceita parte do nome, sem distinção de caixa. Em desktop/tablet, a Pokédex exibe 8 itens por página e Favoritos exibe 24; no celular, ambas exibem 4. Mudanças de largura preservam o primeiro item visível.

`use-catalog-url.ts` lê e atualiza `q`, `type`, `generation` e `page`. A digitação atualiza o campo imediatamente; após 300 ms a busca substitui a entrada atual do histórico. Mudanças de filtros ou busca retornam à primeira página; parâmetros inválidos são normalizados. A Pokédex pede detalhes apenas para os itens da página visível, com no máximo quatro trabalhadores simultâneos. Favoritos, perfil e Arena reutilizam a mesma função e o mesmo QueryClient.

O índice representa espécies em sua variedade padrão. Formas alternativas não aparecem como entradas próprias. A correspondência inicial entre ID de espécie e ID de Pokémon segue o padrão atual da PokéAPI e é conferida ao carregar os itens visíveis; a espécie fornece `varieties.is_default` como alternativa quando necessário. Essa dependência está documentada como limitação, sem chamadas individuais para montar o índice inteiro.

## Detalhes e evoluções

Ao selecionar um Pokémon, `PokemonDetailArea` abre um modal responsivo. `PokemonDetails` consulta a espécie pela URL retornada por `/pokemon/{id}`. `description-utils.ts` escolhe uma descrição não vazia em português, depois inglês, normaliza caracteres de controle e espaços; a interface informa quando mostra inglês e trata ausência de texto. Não há tradução externa.

`evolution-utils.ts` percorre recursivamente `chain.evolves_to`, mantendo ramificações e condições. `evolution-tree.tsx` apresenta a cadeia e permite selecionar outra espécie, inclusive fora da página atual. Espécies sem evolução e cadeia ausente têm tratamento próprio. A aba de ataques em Favoritos lê os métodos de aprendizado do Pokémon e carrega somente os movimentos visíveis da PokéAPI; valores de poder e precisão são os atuais do endpoint, não uma reconstrução histórica.

## Cache e requisições

`QueryProvider` define `staleTime` de 24 horas e `gcTime` de uma hora para dados pouco mutáveis. A janela não provoca refetch ao recuperar foco. O retry é limitado a uma nova tentativa para falhas transitórias, sem repetir abortos ou HTTP 4xx. `query-keys.ts` centraliza as chaves de índice, página, Pokémon, espécie, evolução, tipo, geração, movimentos e preparação da Arena. O `QueryClient` deduplica consultas idênticas entre rotas.

Consultas recebem `AbortSignal`; a página de cards combina o sinal da página com o da consulta individual. A fila deixa de iniciar novos detalhes após cancelamento. A preparação exclusiva de uma batalha é cancelada e removida ao sair ou abandonar, enquanto Pokémon, espécies, tipos e movimentos permanecem elegíveis a reutilização no cache. Não há cache persistido em disco, Service Worker ou proxy.

## Arena e perfil

`arena-data.ts` prepara equipes e relações de tipo usando dados reais da PokéAPI, com amostragem e concorrência limitadas. `battle-engine.ts` contém funções puras para dano, efetividade, escolha e resolução de turnos, troca, HP, PP, dificuldades e dicas após derrota. `arena.tsx` coordena consultas, estado temporário, animação, resultado e confirmação de abandono. `arena-setup.tsx` e `arena-battle.tsx` apresentam preparação e confronto. A Arena é opcional e não muda os dados oficiais do catálogo.

`PreferencesProvider` é a fonte única para favoritos, nome, avatar, tema, equipe, vitórias, derrotas e insígnias. A leitura do `localStorage` ocorre após a montagem para evitar divergência de hidratação. Dados inválidos são filtrados. Equipe aceita até três IDs distintos que ainda estejam nos favoritos; ao remover um favorito, sua vaga é liberada. Perfis anteriores sem tema recebem Mystic, e o progresso legado da Arena é migrado sem inventar confrontos. A conclusão de uma batalha registra vitória ou derrota; abandono não registra resultado. O cache remoto não apaga o progresso local.

## Interface e qualidade

`globals.css` contém tokens, estilos globais, páginas e regras responsivas em ordem de cascata. É o maior arquivo do projeto; a separação física foi adiada para preservar a identidade aprovada sem uma comparação visual automatizada. A coleção de favoritos usa grid baseado na largura disponível, e os sprites respeitam a largura da célula. Layouts menores compactam a navegação e o modal de detalhes. Estados de loading, vazio, erro e nova tentativa existem no catálogo e nas consultas relevantes.

Componentes usam HTML semântico, nomes e labels acessíveis, foco visível e `prefers-reduced-motion`. O diálogo de abandono contém foco e responde a Escape; o navegador controla a confirmação nativa ao fechar ou atualizar a aba. A responsividade e as funcionalidades foram aprovadas pelo usuário em teste manual; a paginação móvel alterada nesta etapa requer sua última conferência local.

Os testes usam Vitest e React Testing Library. Funções de filtros, descrição, evolução e motor são testadas com dados determinísticos; consultas REST são simuladas nos testes. Execute `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run test` e `npm run build` antes da publicação.

## Manutenção

Ao acrescentar um campo da PokéAPI, ajuste primeiro o contrato mínimo em `src/types/pokemon.ts`, depois a transformação e seu teste. Para uma nova consulta, reutilize `poke-api.ts`, adicione uma chave estável em `query-keys.ts` e passe o sinal de cancelamento. Não coloque dados remotos no `localStorage`. Para mudanças de apresentação, preserve os tokens e teste as larguras de notebook e celular antes de alterar a ordem das regras CSS. Não publique URLs de deploy ou resultados de teste sem confirmação real.

## Conformidade com o desafio

Classificações abaixo se baseiam na implementação e nos testes locais. “Dependente de validação manual” não significa falha conhecida; “dependente de publicação” ainda exige GitHub público e Vercel verificados.

| Requisito obrigatório                                  | Situação                       | Evidência                                                                              |
| ------------------------------------------------------ | ------------------------------ | -------------------------------------------------------------------------------------- |
| Frontend, React, Next.js, TypeScript                   | Atendido                       | `src/app/`, `tsconfig.json` strict; sem servidor próprio                               |
| PokéAPI REST exclusiva                                 | Atendido                       | `src/services/poke-api.ts`, `src/constants/api.ts`; testes de erro/URL                 |
| Catálogo com imagem, nome, número e todos os tipos     | Atendido                       | `pokemon-card.tsx`, `pokemon-sprite.tsx`, `catalog-data.ts`; testes de card e fallback |
| Paginação funcional                                    | Atendido                       | `catalog-utils.ts`, `catalog-pagination.tsx`; testes de limites e filtros              |
| Detalhes e descrição da espécie                        | Atendido                       | `pokemon-details.tsx`, `description-utils.ts`; testes de idioma e fallback             |
| Evolução completa, ramificações e espécie sem evolução | Atendido                       | `evolution-utils.ts`, `evolution-tree.tsx`; testes de árvores                          |
| Busca por nome e número no catálogo inteiro            | Atendido                       | `catalog-utils.ts`; testes de busca parcial e número com zeros                         |
| Filtro por tipo combinado com busca e paginação        | Atendido                       | `pokemon-catalog.tsx`, `catalog-utils.ts`; testes de interseção                        |
| Loading, vazio, erro e recuperação                     | Atendido                       | catálogo, detalhes, `ErrorState`, `EmptyState`; testes de falha e estados              |
| Uso responsivo em celular e desktop                    | Dependente de validação manual | Regras em `globals.css`; inspeção visual real pendente                                 |
| README completo                                        | Atendido localmente            | `README.md`, este documento e guia de uso                                              |
| Deploy funcional e GitHub público                      | Dependente de publicação       | Nenhuma URL de produção confirmada; publicação proibida nesta etapa                    |

| Diferencial                     | Situação                 | Evidência                                                                               |
| ------------------------------- | ------------------------ | --------------------------------------------------------------------------------------- |
| Busca parcial e debounce        | Atendido                 | `catalog-utils.ts`, `use-catalog-url.ts`; testes                                        |
| Estado na URL e histórico       | Parcialmente atendido    | Leitura, normalização e testes de URL; voltar/avançar reais pendentes de teste manual   |
| Favoritos persistidos           | Atendido                 | `preferences.tsx`; testes de persistência e dados inválidos                             |
| Filtro por geração              | Atendido                 | `pokemon-catalog.tsx`, `catalog-utils.ts`; testes combinados                            |
| Testes automatizados            | Atendido                 | `tests/`; suíte Vitest executável por `npm run test`                                    |
| Acessibilidade                  | Parcialmente atendido    | Labels, foco, modal e movimento reduzido no código; navegação real por teclado pendente |
| Histórico de commits organizado | Dependente de publicação | Histórico existente preservado; nenhum commit executado nesta etapa                     |
