# PokéMERX

Projeto não oficial criado para o desafio frontend MERX Energia — TI 2026. O objetivo é construir uma Pokédex responsiva com dados da [PokéAPI REST](https://pokeapi.co/docs/v2). **Explore. Descubra. Evolua.**

**Comece pelo [Guia de uso](docs/GUIA_DE_JOGO.md)** para conhecer a navegação, favoritos, equipe e Arena. A [documentação técnica](docs/ARQUITETURA.md) apresenta o fluxo de dados, as decisões e a matriz de requisitos.

**Demonstração em produção:** pendente. A URL real será adicionada somente após publicação e conferência na Vercel. Para testar agora, siga as instruções de execução local abaixo.

## Funcionalidades

**Catálogo, detalhes, favoritos, perfil e mini guia implementados localmente.** A home permite informar um nome de treinador ou seguir sem nome. A Pokédex apresenta espécies na variedade padrão, com 8 Pokémon por página em desktop/tablet e 4 no celular, busca global parcial por nome ou exata por número, filtros combinados de tipo e geração e parâmetros compartilháveis na URL. A ficha abre após a seleção de um Pokémon e mostra descrição, medidas, habilidades, atributos e cadeia evolutiva ramificada. A página de favoritos exibe até 24 sprites por página em desktop/tablet e 4 no celular, com consulta aos ataques por grupo de versões. É possível favoritar qualquer espécie pela ficha, inclusive após selecioná-la na cadeia evolutiva. A saudação do header abre o perfil, onde é possível alterar nome e aparência, montar a equipe e acompanhar resultados e insígnias. A página Sobre inclui um guia compacto.

A rota `/arena` oferece uma simulação recreativa opcional e isolada do catálogo. A seleção de favoritos mostra 12 Pokémon por página em desktop/tablet e 4 no celular, com paginação apenas quando necessária.

O menu lateral pode ser minimizado em telas maiores. Ao filtrar por tipo, a Pokédex mostra uma dica curta de vantagem ofensiva e exemplos reais do filtro, usando a relação de tipos da PokéAPI. O perfil oferece três temas visuais (Valor, Mystic e Instinct), salvos com o avatar; a Arena confirma a saída de uma batalha ativa.

**Obrigatórias:** catálogo com imagem, nome, número e tipos; paginação; busca global por nome ou número; filtro por tipo; ficha com descrição e evolução completa, inclusive ramificações; estados de carregamento, vazio, erro e nova tentativa. Funcionalidades e responsividade foram aprovadas em teste manual; a paginação móvel ajustada por último requer nova conferência.

**Diferenciais:** busca parcial com debounce, geração combinada aos filtros, URL compartilhável, favoritos persistidos, perfil local, testes automatizados e Arena recreativa opcional. O projeto não inclui conta, multiplayer ou sincronização em nuvem.

## Tecnologias

- Next.js (App Router), React e TypeScript estrito: páginas, componentes e tipagem.
- Tailwind CSS e CSS variables: estilos utilitários e tokens visuais.
- TanStack Query: cache e estado das consultas remotas.
- Lucide React: ícones.
- Vitest, React Testing Library e jsdom: testes locais determinísticos.
- ESLint e Prettier: consistência e qualidade do código.

As versões exatas estão em `package-lock.json`.

## Executar localmente

Pré-requisito: Node.js 20.9+ e npm. A fundação foi preparada com Node.js 24.19.0 e npm 11.17.0.

```bash
npm ci
npm run dev
```

Abra `http://localhost:3000` para a home ou `http://localhost:3000/pokedex` para acessar diretamente o catálogo.

| Comando                | Finalidade                      |
| ---------------------- | ------------------------------- |
| `npm run dev`          | Servidor de desenvolvimento     |
| `npm run build`        | Build de produção               |
| `npm run start`        | Servidor de produção após build |
| `npm run lint`         | Verificação ESLint              |
| `npm run typecheck`    | Verificação TypeScript          |
| `npm run format`       | Formatação Prettier             |
| `npm run format:check` | Conferência de formatação       |
| `npm run test`         | Testes em modo não interativo   |
| `npm run test:watch`   | Testes em modo observação       |

## Estrutura

```text
src/
  app/                 home, Pokédex, favoritos, Arena, perfil, sobre, layout e estilos
  components/ui/       componentes básicos reutilizáveis
  constants/           configuração da API
  features/pokemon/    índice, filtros, paginação, cards, detalhes e evolução
  features/arena/      preparação, consultas limitadas, regras e batalha
  features/profile/    identificação local, favoritos, equipe e insígnias
  providers/           TanStack Query
  services/            cliente REST e query keys
  types/               contratos da PokéAPI usados pelo projeto
tests/                 testes e configuração do ambiente
```

## Arquitetura, dados e decisões técnicas

- A comunicação usa `fetch` nativo e a API REST pública, sem backend ou credenciais.
- O cliente centraliza URL, erro HTTP, erro de rede e `AbortSignal`. URLs fora da PokéAPI são rejeitadas.
- Query keys incluem os parâmetros da consulta. Dados estáveis da PokéAPI ficam válidos por 24 horas; consultas inativas saem da memória após uma hora. A janela retoma sem refetch automático. O retry ocorre no máximo uma vez e ignora cancelamentos e HTTP 4xx. Pokédex, favoritos, perfil e Arena compartilham Pokémon, espécies, movimentos e filtros pelo mesmo QueryClient. Consultas exclusivas de preparação da batalha são canceladas e removidas ao sair; dados reutilizáveis permanecem no cache.
- O catálogo usa as listas completas de `/pokemon-species` e `/pokemon`, dimensionadas pelo `count` da API. As espécies formam o índice canônico; o ID liga cada espécie à sua variedade padrão no índice Pokémon. Essa correspondência foi conferida em espécies comuns e com nomes de forma diferentes e verificada novamente nos detalhes da página visível. Caso um item visível não seja a variedade padrão, a referência `varieties.is_default` da espécie resolve a forma correta. Formas alternativas não entram na listagem principal.
- Busca e filtros são aplicados ao índice inteiro antes da paginação. `/type/{name}` fornece IDs de Pokémon e `/generation/{name}` fornece IDs de espécies para a interseção; não há consulta individual para montar os filtros.
- Apenas os 8 Pokémon da página visível em desktop/tablet, ou 4 no celular, têm detalhes carregados, com até quatro requisições simultâneas por página. A cadeia evolutiva é carregada ao abrir sua seção; seus sprites reutilizam o mesmo cache e limite de concorrência. TanStack Query armazena índice, filtros, páginas, Pokémon, espécies e evolução para evitar downloads repetidos. Mudanças rápidas cancelam listas e filtros e interrompem a fila da página anterior; detalhes já em andamento podem concluir e alimentar o cache.
- A rota `/pokedex` usa os parâmetros opcionais `q`, `type`, `generation` e `page`. O campo responde imediatamente; a busca aplicada usa debounce de 300 ms e substitui a entrada atual do histórico para não gerar uma entrada por pausa na digitação. Mudanças de busca ou filtro reiniciam a página, e valores inválidos são removidos ou ajustados.
- A descrição é consultada pela URL de espécie retornada no Pokémon; prefere uma entrada não vazia em português, usa inglês como alternativa identificada e normaliza quebras e caracteres de controle. Algumas espécies não têm texto em português na PokéAPI; se ambos os idiomas faltarem, a ficha informa a ausência sem inventar tradução.
- A evolução segue a URL retornada pela espécie e percorre a árvore recursivamente, preservando ramificações e condições alternativas. Nomes de itens, movimentos e locais permanecem como retornados pela API quando não há tradução disponível.
- A aba de ataques dos favoritos usa `moves.version_group_details` do Pokémon para selecionar o grupo de versões e as condições de aprendizado. Consulta detalhes de apenas oito ataques visíveis por vez via URLs da PokéAPI; cada ataque tem cache próprio e aceita nova tentativa. Poder, precisão, PP, tipo e categoria são os valores atuais do endpoint de movimento, não uma reconstrução histórica para a versão escolhida.
- A rota `/arena` forma uma equipe de três favoritos distintos. Os ataques ofensivos são escolhidos automaticamente entre movimentos aprendíveis em um grupo de versões válido para cada Pokémon, priorizando poder e variedade de tipos. Cada consulta considera até 20 movimentos por Pokémon, em lotes de quatro, com cache por URL. Os três adversários vêm de espécies das gerações I, IV e VII consultadas na PokéAPI; até cinco candidatos por geração são comparados com a média de atributos da equipe. Caso os dados ou ataques de uma espécie não estejam disponíveis, a preparação pode pedir nova tentativa.
- A Arena tem quatro dificuldades progressivas. Fácil começa liberada; a primeira vitória em cada dificuldade concede a insígnia correspondente e libera a seguinte. Derrotas e vitórias repetidas não duplicam insígnias. A composição adversária considera a força média da equipe; nas dificuldades maiores, a escolha de movimentos passa a considerar efetividade e, no Mestre, poder e precisão. A dificuldade não modifica os atributos base.
- A seleção adversária usa uma amostra limitada para conter chamadas à API; por isso, a diferença de força entre equipes pode variar e não há garantia de equilíbrio exato em todas as combinações de favoritos.
- Cada equipe mantém HP e PP individuais. Trocar um Pokémon ativo consome um turno, exceto quando a troca é obrigatória após nocaute ou falta de PP. O adversário substitui automaticamente integrantes sem HP ou PP. Se nenhuma opção utilizável restar, a batalha termina. Após derrota, uma dica usa eventos registrados no confronto. A Arena usa nível fixo 50: HP = atributo base + 60; demais = atributo base + 5, sem IV, EV ou natureza. Dano = ⌊(((22 × poder × ataque / defesa) / 50) + 2) × bônus de mesmo tipo (1,5) × efetividade × variação de 0,85 a 1⌋, com mínimo 1 salvo imunidade. Ataques especiais usam ataque e defesa especiais; velocidade define a ordem e empates são sorteados. É uma simulação simplificada, com dados atuais da PokéAPI, sem reconstrução histórica das regras de cada jogo.
- O catálogo ocupa a largura disponível. A ficha abre em modal centralizado e rolável, com fechamento por botão ou Escape; a paginação aparece somente quando há mais de uma página.
- O nome, os IDs favoritos e o perfil ficam no `localStorage`. O perfil guarda avatar, tema, equipe de até três favoritos, vitórias, derrotas e insígnias. Perfis antigos recebem o tema Mystic sem perder progresso; valores de tema inválidos são descartados. A Arena e o perfil usam o mesmo estado; remover um favorito da equipe libera sua vaga. Progresso antigo da Arena é migrado: dificuldades já desbloqueadas implicam as vitórias anteriores mínimas, mas confrontos anteriores não registrados não são inventados. Não há conta ou sincronização entre dispositivos. Dados inválidos são ignorados; a hidratação ocorre após a montagem para evitar divergência com o HTML inicial.
- Sprites padrão da PokéAPI são exibidos em pixel art. Há fallback para sprite da geração V, artwork oficial e placeholder local.
- Na ficha selecionada, o sprite animado retornado pela PokéAPI (geração V ou Showdown) é usado quando disponível. `prefers-reduced-motion` usa o sprite estático e reduz as transições. Cards têm apenas animações CSS leves, sem alterar o layout.
- As fontes são carregadas por `next/font/google` no build e servidas localmente: Press Start 2P nos destaques e Inter nos textos.

## Assets e créditos

- `public/pixel-landscape-rich.png`: panorama independente em pixel art gerado para este projeto com a ferramenta integrada de geração de imagens, com árvores, montanhas, nuvens, vegetação e centro de atendimento fictício. É usado no header e na Home; nenhuma imagem completa da interface é usada como fundo.
- Avatares e representações provisórias de insígnias: SVGs existentes no projeto. Os PNGs originais [Boulder](https://archives.bulbagarden.net/wiki/File:Boulder_Badge.png), [Zephyr](https://archives.bulbagarden.net/wiki/File:Zephyr_Badge.png), [Stone](https://archives.bulbagarden.net/wiki/File:Stone_Badge.png), [Coal](https://archives.bulbagarden.net/wiki/File:Coal_Badge.png), [Valor](https://archives.bulbagarden.net/wiki/File:Team_Valor_emblem.png), [Mystic](https://archives.bulbagarden.net/wiki/File:Team_Mystic_emblem.png) e [Instinct](https://archives.bulbagarden.net/wiki/File:Team_Instinct_emblem.png) foram identificados no Bulbagarden Archives. As páginas os classificam como arte protegida com alegação de _fair use_, não como imagens com licença aberta para redistribuição. O servidor bloqueou o download direto (HTTP 403); os sete PNGs locais e sua substituição na interface permanecem pendentes. A associação das insígnias às dificuldades é uma adaptação recreativa do PokéMERX.
- Sprites estáticos e animados: URLs retornadas pela PokéAPI, hospedadas no [repositório PokeAPI/sprites](https://github.com/PokeAPI/sprites). A [licença do repositório](https://github.com/PokeAPI/sprites/blob/master/LICENCE.txt) informa que o conteúdo das imagens é © The Pokémon Company; o projeto faz uso demonstrativo e não oficial. Informações dos Pokémon vêm da API REST.
- [Press Start 2P](https://github.com/google/fonts/blob/main/ofl/pressstart2p/OFL.txt) e [Inter](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt): Google Fonts, licença SIL Open Font License.

## Limitações e próximas etapas

A política atual exclui formas alternativas para manter busca, filtros e geração coerentes com o catálogo de espécies. A associação inicial entre IDs de espécie e Pokémon depende do padrão atual da PokéAPI; itens visíveis são conferidos e resolvidos pela variedade padrão quando necessário. A ficha é aberta em modal e não possui URL própria. A paginação móvel precisa da última conferência manual; o deploy público ainda precisa ser realizado e validado.

As funcionalidades e a responsividade anteriores foram aprovadas pelo usuário em teste manual. O ajuste final de paginação ainda não recebeu essa conferência.

## Dificuldades e verificações

A PokéAPI separa IDs de espécies e variedades, por isso o índice usa espécies e confere a variedade padrão ao carregar cada card. Sprites e descrições podem faltar; há fallback visual e mensagem de ausência. O download dos sete PNGs de insígnias e emblemas foi bloqueado pelo servidor de origem, e a condição de redistribuição exige cuidado antes de uma publicação pública.

As regras de layout e os estados principais têm testes automatizados, complementados pela validação manual do usuário. Execute `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run test`, `npm run build` e `npm audit --omit=dev` antes de publicar. A paginação móvel deve ser conferida novamente no localhost.

## Deploy

**Pendente.** Este repositório ainda precisa ser conectado a um projeto Vercel. Após o primeiro deploy e a validação das rotas em produção, registrar aqui a URL real.
