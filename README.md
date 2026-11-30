# PokéMERX

PokéMERX é uma Pokédex responsiva criada para o desafio frontend MERX Energia — TI 2026. O projeto consulta dados reais da [PokéAPI REST](https://pokeapi.co/docs/v2) e reúne busca, filtros e fichas de Pokémon em uma interface em português. É um projeto independente e não oficial.

- **Aplicação online:** [https://pokemerx.vercel.app](https://pokemerx.vercel.app)
- **Guia de Jogo:** [Como usar a Pokédex e a Arena](docs/GUIA_DE_JOGO.md)
- **Documentação técnica:** [Arquitetura, dados e matriz de requisitos](docs/ARQUITETURA.md)

O código está no [repositório público do projeto](https://github.com/Jvdev21/pokemerx). A branch `main` é a referência da entrega.

## Funcionalidades

| Escopo       | Recursos                                                                                                                                                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Obrigatórios | Catálogo responsivo e paginado com imagem, nome, número e tipos. Busca global por nome ou número, filtro por tipo e fichas com descrição e cadeia evolutiva completa. Estados de carregamento, vazio, erro e nova tentativa. |
| Diferenciais | Busca parcial com debounce, até dois tipos combinados com geração e URL compartilhável. Favoritos locais com consulta de ataques por versão, perfil com equipe e conquistas, e Arena opcional com batalhas por turnos.       |

Para explorar o fluxo principal, abra a Pokédex e combine a busca por `006` com **Fogo**, **Voador** e **Geração I**. Abra a ficha de Charizard e navegue pela aba **Evolução**.

## Instalação e execução

Use **Git, Node.js 24.15 ou superior na série 24 e npm 11**. O ambiente verificado usou Node.js **24.19.0** e npm **11.17.0**. A recomendação considera também as dependências de teste travadas no lockfile, incluindo o jsdom. A instalação e o build precisam de internet para baixar dependências e fontes. A consulta de Pokémon usa a API pública e dispensa conta, token ou arquivo `.env`.

### 1. Clone e instale

```bash
git clone https://github.com/Jvdev21/pokemerx.git
cd pokemerx
npm ci
```

`npm ci` instala as versões do `package-lock.json`.

### 2. Inicie o desenvolvimento

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) ou vá direto à [Pokédex](http://localhost:3000/pokedex). Se a porta estiver ocupada, use o endereço exibido no terminal pelo Next.js.

### 3. Execute em modo de produção

Encerre o servidor de desenvolvimento com `Ctrl+C` antes de usar a mesma porta.

```bash
npm run build
npm run start
```

Acesse [http://localhost:3000](http://localhost:3000). Para testar pelo celular em uma rede local confiável, depois do build inicie o servidor com `npm run start -- --hostname 0.0.0.0 --port 3000` e abra `http://<IPv4-do-computador>:3000` no dispositivo conectado à mesma rede.

## Tecnologias e scripts

| Tecnologia                                     | Finalidade                                         |
| ---------------------------------------------- | -------------------------------------------------- |
| Next.js App Router, React e TypeScript estrito | Rotas, componentes e contratos dos dados           |
| Tailwind CSS, CSS e Lucide React               | Estilos responsivos, tokens visuais e ícones       |
| TanStack Query e PokéAPI REST                  | Consultas, cache e integração com a fonte de dados |
| Vitest, React Testing Library e jsdom          | Testes de regras e interações da interface         |
| ESLint e Prettier                              | Verificação estática e consistência da formatação  |

| Comando                | Finalidade                                     |
| ---------------------- | ---------------------------------------------- |
| `npm run dev`          | Inicia o servidor de desenvolvimento           |
| `npm run build`        | Gera o build de produção e verifica TypeScript |
| `npm run start`        | Serve o build de produção                      |
| `npm run lint`         | Verifica as regras do ESLint                   |
| `npm run typecheck`    | Verifica os tipos sem gerar JavaScript         |
| `npm run format`       | Aplica a formatação do Prettier aos arquivos   |
| `npm run format:check` | Verifica a formatação sem alterar arquivos     |
| `npm run test`         | Executa a suíte uma vez                        |
| `npm run test:watch`   | Reexecuta testes conforme os arquivos mudam    |

Em um clone limpo, rode o build ou inicie o servidor de desenvolvimento antes do typecheck para gerar as declarações de rotas do Next.js. A suíte usa respostas simuladas para testar filtros, paginação, falhas da API, evolução, persistência e regras da Arena. A última execução aprovou **85 testes automatizados**. Para verificar dependências de produção, use `npm audit --omit=dev`.

## Arquitetura e decisões

As rotas ficam em `src/app/`. As regras e interfaces específicas ficam em `src/features/`, separadas em Pokédex, Arena e perfil. O cliente REST e as chaves de consulta ficam em `src/services/`. As preferências ficam no navegador. A [documentação técnica](docs/ARQUITETURA.md) detalha os módulos, o fluxo de dados, o cache e o motor de batalha.

- **Espécie e variedade têm identificadores distintos.** O catálogo indexa espécies e confere a variedade padrão ao carregar os cards. Isso preserva a busca e os filtros sem buscar detalhes de todo o catálogo.
- **Busca global com poucas requisições.** A aplicação cruza o índice com os conjuntos de tipo e geração antes de paginar. O cache compartilha dados entre telas e os detalhes são carregados conforme a página.
- **Dados incompletos na API.** Sprites e descrições podem faltar. A interface tenta imagens alternativas e indica quando a descrição está em inglês ou indisponível.

## Limitações

- O catálogo principal mostra uma variedade padrão por espécie. A ficha abre em modal e não tem URL própria.
- Favoritos, equipe e resultados da Arena ficam no armazenamento do navegador. O projeto não oferece conta nem sincronização entre dispositivos.
- A Arena usa regras simplificadas e uma amostra limitada de adversários. A força relativa das equipes pode variar.

## Créditos e assets

- **Dados e sprites:** [PokéAPI](https://pokeapi.co/docs/v2) e [PokeAPI/sprites](https://github.com/PokeAPI/sprites). As imagens de Pokémon pertencem à The Pokémon Company, conforme o [aviso do repositório](https://github.com/PokeAPI/sprites/blob/master/LICENCE.txt).
- **Cenário:** [panorama em pixel art](public/pixel-landscape-rich.png) gerado para o projeto, usado no cabeçalho, na Home e na Arena.
- **Avatares e insígnias:** ilustrações SVG locais em [trainer-avatar.tsx](src/features/profile/trainer-avatar.tsx) e [badges.tsx](src/features/profile/badges.tsx). As imagens consultadas no [Bulbagarden Archives](https://archives.bulbagarden.net/wiki/Main_Page) serviram de referência. Elas não foram incorporadas por não terem indicação de licença aberta.
- **Fontes:** [Press Start 2P](https://github.com/google/fonts/blob/main/ofl/pressstart2p/OFL.txt) e [Inter](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt), sob SIL Open Font License. O Next.js baixa as fontes no build e as serve localmente.
