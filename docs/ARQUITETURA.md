# Arquitetura do PokéMERX

Para instalar e executar o projeto, consulte o [README](../README.md). Para instruções de uso, consulte o [Guia de Jogo](GUIA_DE_JOGO.md).

## Visão geral

Aplicação frontend em Next.js App Router, React e TypeScript em modo estrito. O Next.js gera as páginas, e os componentes interativos consultam diretamente a [PokéAPI REST](https://pokeapi.co/docs/v2). O projeto dispensa backend próprio, banco de dados e autenticação. As preferências pessoais ficam no navegador.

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

## Versões das tecnologias

O ambiente de validação usou Node.js **24.19.0** e npm **11.17.0**. Os pré-requisitos de execução estão no [README](../README.md#instalação-e-execução). A tabela registra as versões exatas das dependências diretas instaladas por `npm ci`, conforme o [lockfile](../package-lock.json).

| Área                   | Tecnologias e versões                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Framework e interface  | Next.js **16.4.6**, React e React DOM **19.3.1**                                                                 |
| Tipagem                | TypeScript **6.0.3**, `@types/node` **26.6.11**, `@types/react` **19.3.3**, `@types/react-dom` **19.3.0**        |
| Estilos e ícones       | Tailwind CSS e `@tailwindcss/postcss` **4.3.5**, Lucide React **1.81.0**                                         |
| Consultas e cache      | TanStack Query **5.108.4**                                                                                       |
| Testes                 | Vitest **5.1.2**, React Testing Library **16.3.3**, jest-dom **8.0.0**, user-event **14.6.13**, jsdom **31.0.1** |
| Qualidade e formatação | ESLint **9.39.5**, `eslint-config-next` **16.4.6**, Prettier **3.10.1**                                          |

## Integração REST e fluxo do catálogo

1. `poke-api.ts` centraliza o `fetch`, os sinais de cancelamento, a validação das respostas e os erros. `catalog-data.ts` consulta `/pokemon-species` e `/pokemon` usando o total informado pela API e monta um índice ordenado por ID de espécie.
2. `use-catalog-filters.ts` consulta os conjuntos de `/type/{name}` e `/generation/{name}`. `catalog-utils.ts` aplica busca textual parcial ou numérica exata e intersecta os conjuntos de tipos e geração antes de paginar.
3. `loadCatalogPage` busca os detalhes da página visível com até quatro consultas em paralelo. A Pokédex exibe 8 itens no desktop e tablet, e 4 no celular. Favoritos exibe 24 e 4. Ao redimensionar, a página é ajustada para manter o item que iniciava a página anterior dentro dos resultados visíveis.

`use-catalog-url.ts` lê e atualiza `q`, `type`, `generation` e `page`. O campo responde à digitação imediatamente. Após 300 ms, a busca substitui a entrada atual do histórico. Mudanças de busca ou filtro retornam à primeira página. Parâmetros inválidos são normalizados. Favoritos, perfil e Arena reutilizam o carregamento de detalhes e o mesmo `QueryClient`.

O índice representa espécies em sua variedade padrão. Formas alternativas não aparecem como entradas próprias. A correspondência inicial entre ID de espécie e ID de Pokémon segue o padrão atual da PokéAPI e é conferida ao carregar os itens visíveis; a espécie fornece `varieties.is_default` como alternativa quando necessário. Essa dependência está documentada como limitação, sem chamadas individuais para montar o índice inteiro.

`catalog-filter-controls.tsx` renderiza a busca, os seletores e os chips. `use-catalog-filters.ts` coordena o carregamento das opções e a nova tentativa em caso de falha. `catalog-type-filters.ts` limita a seleção a dois tipos, aceita a remoção individual e exclui da lista os tipos especiais `unknown`, `shadow` e `stellar`. A URL usa `type` repetido para dois tipos e continua compatível com um tipo só.

## Detalhes e evoluções

Ao selecionar um Pokémon, `PokemonDetailArea` abre um modal responsivo. `PokemonDetails` consulta a espécie pela URL retornada por `/pokemon/{id}`. `description-utils.ts` escolhe uma descrição não vazia em português, depois inglês, normaliza caracteres de controle e espaços; a interface informa quando mostra inglês e trata ausência de texto. Não há tradução externa.

`evolution-utils.ts` percorre recursivamente `chain.evolves_to`, mantendo ramificações e condições. `evolution-tree.tsx` permite selecionar qualquer espécie da árvore, inclusive fora da página atual. Cada árvore parte da raiz e usa `aria-current` para indicar o Pokémon selecionado. A aba ativa pertence ao modal e é preservada ao trocar de espécie. Espécies sem evolução e cadeias ausentes têm tratamento próprio.

A aba **Ataques** de Favoritos usa `moves.version_group_details` para apresentar métodos de aprendizado por grupo de versões. A consulta carrega até oito movimentos por página. Poder, precisão, PP, tipo e categoria vêm do endpoint atual de cada movimento.

`PokemonSprite` usa os sprites da API, com alternativas entre gerações, ilustração oficial e um marcador local. Na ficha e na Arena, usa animação quando disponível e respeita `prefers-reduced-motion`. O jogador na Arena usa a vista traseira quando a PokéAPI fornece essa imagem.

## Cache e requisições

`QueryProvider` define `staleTime` de 24 horas e `gcTime` de uma hora para dados pouco mutáveis. A janela não provoca refetch ao recuperar foco. Falhas transitórias permitem até duas novas tentativas. Cancelamentos e HTTP 4xx ficam fora do retry. `query-keys.ts` centraliza as chaves de índice, página, Pokémon, espécie, evolução, tipo, geração, movimentos e preparação da Arena. O `QueryClient` deduplica consultas idênticas entre rotas.

Consultas recebem `AbortSignal`; a página de cards combina o sinal da página com o da consulta individual. A fila deixa de iniciar novos detalhes após cancelamento. A preparação exclusiva de uma batalha é cancelada e removida ao sair ou abandonar, enquanto Pokémon, espécies, tipos e movimentos permanecem elegíveis a reutilização no cache. Não há cache persistido em disco, Service Worker ou proxy.

## Arena e motor de batalha

`arena-data.ts` prepara equipes e relações de tipo usando dados reais da PokéAPI, com amostragem e concorrência limitadas. `battle-engine.ts` contém funções puras para dano, efetividade, escolha e resolução de turnos, troca, HP, PP, dificuldades e dicas após derrota. `arena.tsx` coordena consultas, estado temporário, animação, resultado e confirmação de abandono. `arena-setup.tsx` apresenta a preparação. `arena-battle.tsx` compõe o campo e o HP (`arena-battlefield.tsx`), os controles (`arena-battle-controls.tsx`), o diálogo de equipes (`arena-roster-dialog.tsx`) e as mensagens (`arena-battle-messages.tsx`). A Arena é opcional e não muda os dados oficiais do catálogo.

- **Preparação:** cada equipe tem três Pokémon. A do jogador vem dos favoritos. A equipe adversária é escolhida entre até cinco candidatos de cada uma das gerações I, IV e VII, conforme a força média da equipe do jogador e a dificuldade. A amostragem limita chamadas e pode produzir diferenças de força entre equipes.
- **Movimentos:** a preparação escolhe um grupo de versões disponível para cada Pokémon. Analisa até 20 movimentos em lotes de quatro e seleciona até quatro ataques ofensivos, priorizando poder e variedade de tipos.
- **Motor:** usa nível fixo 50, sem IV, EV ou natureza. O HP máximo é o atributo base mais 60, e os demais atributos recebem 5 pontos. A base do dano é `(22 × poder × ataque / defesa) / 50 + 2`. Ataque e defesa são os da categoria física ou especial. A base é multiplicada pela efetividade, pelo bônus de mesmo tipo de 1,5 quando aplicável e pela variação de 0,85 a 1. O dano é arredondado para baixo, com mínimo de 1 quando o alvo não é imune. Velocidade define a ordem, e empates são sorteados.
- **Dificuldade:** Fácil e Normal sorteiam um dos ataques disponíveis. Difícil prioriza a efetividade. Mestre também pondera poder e precisão.
- **Estado:** os integrantes mantêm HP e PP próprios durante o confronto. A interface muda de disposição conforme o tamanho e a orientação da tela sem recriar o estado da batalha.

## Perfil e persistência

`PreferencesProvider` é a fonte única para favoritos, nome, avatar, tema, equipe, vitórias, derrotas e insígnias. A leitura do `localStorage` ocorre após a montagem para evitar divergência de hidratação. Dados inválidos são filtrados. A equipe aceita até três IDs distintos que ainda estejam nos favoritos. Ao remover um favorito, sua vaga é liberada. O avatar define o tema em todas as leituras e alterações do perfil. O identificador legado `green` é migrado para `yellow`.

A conclusão de uma batalha registra vitória ou derrota. O abandono descarta apenas o confronto em memória. A migração do progresso legado registra o mínimo de vitórias indicado pelos desbloqueios anteriores. Consultas e cache remoto ficam separados das preferências persistidas.

## Interface e qualidade

`arena-selection.css` define quatro colunas para até 12 Pokémon no desktop e tablet, e duas colunas para até quatro no celular. O limite da página e o breakpoint de 600 px acompanham `useResponsivePageSize`. Quando preparação e equipe aparecem lado a lado, o grid usa a altura do painel vizinho e distribui as filas igualmente. No layout empilhado, a grade usa a altura natural das células.

`globals.css` mantém os tokens, a base compartilhada e os estilos existentes. O layout raiz carrega `arena-battle.css`, `arena-selection.css` e `catalog-filters.css` após a base, de modo que as regras específicas mantenham a precedência. As regras do seletor de tipos e dos chips ficam juntas na mesma folha. A Arena mantém o mesmo componente de batalha nas duas orientações, com uma coluna em retrato e campo e controles lado a lado em paisagem e no desktop. A seleção da equipe usa um diálogo nativo. Estados de carregamento, vazio, erro e nova tentativa existem no catálogo e nas consultas relevantes.

Componentes usam HTML semântico, rótulos acessíveis, foco visível e `prefers-reduced-motion`. O diálogo de abandono contém foco e responde a Escape. O navegador controla a confirmação nativa ao fechar ou atualizar a aba.

Os testes usam Vitest, React Testing Library e jsdom. Funções de filtros, descrição, evolução e motor usam dados determinísticos. As consultas REST são simuladas nas suítes. Os comandos de validação estão na seção [Tecnologias e scripts](../README.md#tecnologias-e-scripts).

## Manutenção

Ao acrescentar um campo da PokéAPI, ajuste o contrato em `src/types/pokemon.ts`, depois a transformação e seu teste. Para uma nova consulta, reutilize `poke-api.ts`, adicione uma chave estável em `query-keys.ts` e passe o sinal de cancelamento. Mantenha os dados remotos no `QueryClient` e as preferências no `localStorage`. Ao editar os estilos, preserve a ordem das folhas e confira a interface em notebook e celular.

## Conformidade com o desafio

As evidências abaixo se referem à versão de entrega. A aplicação está na [Vercel](https://pokemerx.vercel.app) e o código está no [repositório público](https://github.com/Jvdev21/pokemerx).

| Requisito obrigatório                                  | Situação | Evidência                                                                                     |
| ------------------------------------------------------ | -------- | --------------------------------------------------------------------------------------------- |
| Frontend, React, Next.js, TypeScript                   | Atendido | `src/app/`, `tsconfig.json` strict; sem servidor próprio                                      |
| PokéAPI REST exclusiva                                 | Atendido | `src/services/poke-api.ts`, `src/constants/api.ts`; testes de erro/URL                        |
| Catálogo com imagem, nome, número e todos os tipos     | Atendido | `pokemon-card.tsx`, `pokemon-sprite.tsx`, `catalog-data.ts`; testes de card e fallback        |
| Paginação funcional                                    | Atendido | `catalog-utils.ts`, `catalog-pagination.tsx`; testes de limites e filtros                     |
| Detalhes e descrição da espécie                        | Atendido | `pokemon-details.tsx`, `description-utils.ts`; testes de idioma e fallback                    |
| Evolução completa, ramificações e espécie sem evolução | Atendido | `evolution-utils.ts`, `evolution-tree.tsx`; testes de árvores                                 |
| Busca por nome e número no catálogo inteiro            | Atendido | `catalog-utils.ts`; testes de busca parcial e número com zeros                                |
| Filtro por tipo combinado com busca e paginação        | Atendido | `pokemon-catalog.tsx`, `catalog-utils.ts`; testes de interseção                               |
| Loading, vazio, erro e recuperação                     | Atendido | catálogo, detalhes, `ErrorState`, `EmptyState`; testes de falha e estados                     |
| Uso responsivo em celular e desktop                    | Atendido | CSS responsivo, testes de paginação e estado da batalha e validação manual                    |
| README completo                                        | Atendido | README, guia de jogo e documentação técnica                                                   |
| Deploy funcional e GitHub público                      | Atendido | [Vercel](https://pokemerx.vercel.app) e [GitHub público](https://github.com/Jvdev21/pokemerx) |

| Diferencial                     | Situação              | Evidência                                                                               |
| ------------------------------- | --------------------- | --------------------------------------------------------------------------------------- |
| Busca parcial e debounce        | Atendido              | `catalog-utils.ts`, `use-catalog-url.ts`; testes                                        |
| Estado na URL e histórico       | Parcialmente atendido | Leitura, normalização e testes de URL; voltar/avançar reais pendentes de teste manual   |
| Favoritos persistidos           | Atendido              | `preferences.tsx`; testes de persistência e dados inválidos                             |
| Filtro por geração              | Atendido              | `pokemon-catalog.tsx`, `catalog-utils.ts`; testes combinados                            |
| Testes automatizados            | Atendido              | `tests/`; suíte Vitest executável por `npm run test`                                    |
| Acessibilidade                  | Parcialmente atendido | Labels, foco, modal e movimento reduzido no código; navegação real por teclado pendente |
| Histórico de commits organizado | Atendido              | Histórico versionado disponível no GitHub                                               |
