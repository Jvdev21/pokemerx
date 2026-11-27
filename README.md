# PokéMERX

Projeto não oficial criado para o desafio frontend MERX Energia — TI 2026. O objetivo é construir uma Pokédex responsiva com dados da [PokéAPI REST](https://pokeapi.co/docs/v2). **Explore. Descubra. Evolua.**

## Status

**Catálogo, detalhes e favoritos implementados localmente.** A home permite informar um nome de treinador ou seguir sem nome. A Pokédex apresenta espécies na variedade padrão, com 8 Pokémon por página, busca global parcial por nome ou exata por número, filtros combinados de tipo e geração e parâmetros compartilháveis na URL. A ficha mostra descrição, medidas, habilidades, atributos e cadeia evolutiva ramificada. É possível favoritar qualquer espécie pela ficha, inclusive após selecioná-la na cadeia evolutiva. Favoritos e nome são persistidos no navegador.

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
  app/                 home, Pokédex, favoritos, sobre, layout e estilos
  components/ui/       componentes básicos reutilizáveis
  constants/           configuração da API
  features/pokemon/    índice, filtros, paginação, cards, detalhes e evolução
  features/profile/    identificação local e favoritos
  providers/           TanStack Query
  services/            cliente REST e query keys
  types/               contratos da PokéAPI usados pelo projeto
tests/                 testes e configuração do ambiente
```

## Decisões iniciais

- A comunicação usa `fetch` nativo e a API REST pública, sem backend ou credenciais.
- O cliente centraliza URL, erro HTTP, erro de rede e `AbortSignal`. URLs fora da PokéAPI são rejeitadas.
- Query keys incluem os parâmetros da consulta. Dados ficam atualizados por cinco minutos no cache e consultas inativas são removidas após trinta minutos. O retry ocorre no máximo uma vez e ignora erros HTTP 4xx.
- O catálogo usa as listas completas de `/pokemon-species` e `/pokemon`, dimensionadas pelo `count` da API. As espécies formam o índice canônico; o ID liga cada espécie à sua variedade padrão no índice Pokémon. Essa correspondência foi conferida em espécies comuns e com nomes de forma diferentes e verificada novamente nos detalhes da página visível. Caso um item visível não seja a variedade padrão, a referência `varieties.is_default` da espécie resolve a forma correta. Formas alternativas não entram na listagem principal.
- Busca e filtros são aplicados ao índice inteiro antes da paginação. `/type/{name}` fornece IDs de Pokémon e `/generation/{name}` fornece IDs de espécies para a interseção; não há consulta individual para montar os filtros.
- Apenas os 8 Pokémon da página visível têm detalhes carregados, com até quatro requisições simultâneas por página. A cadeia evolutiva é carregada ao abrir sua seção; seus sprites reutilizam o mesmo cache e limite de concorrência. TanStack Query armazena índice, filtros, páginas, Pokémon, espécies e evolução para evitar downloads repetidos. Mudanças rápidas cancelam listas e filtros e interrompem a fila da página anterior; detalhes já em andamento podem concluir e alimentar o cache.
- A rota `/pokedex` usa os parâmetros opcionais `q`, `type`, `generation` e `page`. O campo responde imediatamente; a busca aplicada usa debounce de 300 ms. Mudanças de busca ou filtro reiniciam a página, e valores inválidos são removidos ou ajustados.
- A descrição é consultada pela URL de espécie retornada no Pokémon; prefere português e usa inglês como alternativa, com indicação do idioma.
- A evolução segue a URL retornada pela espécie e percorre a árvore recursivamente, preservando ramificações e condições alternativas. Nomes de itens, movimentos e locais permanecem como retornados pela API quando não há tradução disponível.
- O nome de treinador e os IDs favoritos ficam no `localStorage`. Não há conta, autenticação ou sincronização entre dispositivos. Valores inválidos de favoritos são ignorados; a hidratação ocorre após a montagem para evitar divergência com o HTML inicial.
- Sprites padrão da PokéAPI são exibidos em pixel art. Há fallback para sprite da geração V, artwork oficial e placeholder local.
- Na ficha selecionada, o sprite animado retornado pela PokéAPI (geração V ou Showdown) é usado quando disponível. `prefers-reduced-motion` usa o sprite estático e reduz as transições. Cards têm apenas animações CSS leves, sem alterar o layout.
- As fontes são carregadas por `next/font/google` no build e servidas localmente: Press Start 2P nos destaques e Inter nos textos.

## Assets e créditos

- `public/pixel-landscape-rich.png`: panorama independente em pixel art gerado para este projeto com a ferramenta integrada de geração de imagens, com árvores, montanhas, nuvens, vegetação e centro de atendimento fictício. É usado no header, na Home e na base da sidebar; nenhuma imagem completa da interface é usada como fundo.
- `public/pixel-landscape.svg`: cenário vetorial anterior, mantido no projeto, mas não usado na interface atual.
- Sprites estáticos e animados: URLs retornadas pela PokéAPI, hospedadas no [repositório PokeAPI/sprites](https://github.com/PokeAPI/sprites). A [licença do repositório](https://github.com/PokeAPI/sprites/blob/master/LICENCE.txt) informa que o conteúdo das imagens é © The Pokémon Company; o projeto faz uso demonstrativo e não oficial. Informações dos Pokémon vêm da API REST.
- [Press Start 2P](https://github.com/google/fonts/blob/main/ofl/pressstart2p/OFL.txt) e [Inter](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt): Google Fonts, licença SIL Open Font License.

## Limitações e próximas etapas

A política atual exclui formas alternativas para manter busca, filtros e geração coerentes com o catálogo de espécies. A associação inicial entre IDs de espécie e Pokémon depende do padrão atual da PokéAPI; itens visíveis são conferidos e resolvidos pela variedade padrão quando necessário. A ficha é aberta no painel ou modal e não possui URL própria. Antes da entrega final ainda são necessários revisão visual em navegador, testes manuais e validação do deploy público.

Ilustrações independentes de treinador e Pikachu não existem no projeto; se forem adicionadas, recomenda-se SVG ou PNG transparente com cerca de 160 × 220 px e 120 × 120 px, respectivamente, com origem e licença verificadas.

## Deploy

**Pendente.** Este repositório ainda precisa ser conectado a um projeto Vercel. Após o primeiro deploy e a validação das rotas em produção, registrar aqui a URL real.
