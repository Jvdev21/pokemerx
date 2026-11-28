# AGENTS.md — MERX Energia | Teste Frontend 2026

## 1. Missão e escopo
Construir uma Pokédex profissional para o processo seletivo MERX Energia. Prazo: 30/11/2026 às 23h59 (horário de Recife). A entrega é exclusivamente o link do repositório público GitHub, por resposta ao e-mail original. Deploy funcional e README são obrigatórios. Não publicar, enviar e-mail, fazer push ou alterar visibilidade sem autorização. O candidato precisa compreender e defender todo o código.

## 2. Fontes e stack
- API REST pública: https://pokeapi.co/api/v2/
- Documentação: https://pokeapi.co/docs/v2
- Proibido GraphQL. Não criar backend, banco ou autenticação desnecessários.
- Preferir Next.js App Router, React, TypeScript strict, Tailwind CSS, TanStack Query, Lucide React, Vitest, React Testing Library, ESLint, Prettier e npm. Vercel para deploy.
- Verificar versões estáveis compatíveis com Node e ambiente existentes; respeitar lockfile. Evitar dependências sem benefício claro.
- Inspecionar arquivos e git status antes de editar. Preservar trabalho existente. Não executar comandos destrutivos nem expor segredos.

## 3. Requisitos e critérios de aceite
### Obrigatórios (P0)
- Catálogo paginado com imagem, nome, número e todos os tipos de cada Pokémon.
- Detalhes acessíveis por rota ou modal: descrição da espécie e cadeia evolutiva completa, inclusive ramificações e espécies sem evolução.
- Busca por nome ou número no catálogo inteiro, não apenas na página atual.
- Filtro por tipo combinado com busca e paginação; aplicar filtros antes de paginar, recalcular total e ajustar/resetar página quando necessário.
- Estados de carregamento, vazio, erro e recuperação por nova tentativa. Não confundir erro com ausência de resultados.
- Interface responsiva e utilizável em celular e desktop.
- README completo e deploy funcional. Não declarar entrega concluída sem validar os dois.

### Diferenciais (P1, após P0)
- Busca parcial por nome; debounce (~300 ms), sem atrasar atualização do input.
- Estado na URL (q, type, generation, page; parâmetros opcionais), suportando reload, links compartilháveis e voltar/avançar.
- Favoritos por ID persistidos no localStorage, com tratamento de dados inválidos e hidratação segura.
- Filtro por geração integrado à mesma pipeline.
- Testes automatizados, acessibilidade e commits organizados.

## 4. Estratégia de dados
Endpoints REST relevantes (confirmar contratos na documentação):
- GET /pokemon?limit=...&offset=...: índice com nomes e URLs; usar count para dimensionar o catálogo, sem fixar quantidade.
- GET /pokemon/{id-or-name}: imagem, tipos, número, stats e referência species.url.
- GET /pokemon-species/{id-or-name}: flavor_text_entries e evolution_chain.url; seguir referência da espécie, pois IDs de formas e espécies podem diferir.
- GET /evolution-chain/{id}: árvore recursiva chain.evolves_to; não achatar em uma única sequência que perca ramificações.
- GET /type e /type/{id-or-name}: opções e conjunto de Pokémon do tipo.
- GET /generation e /generation/{id-or-name}: opções e conjunto de espécies da geração.

Manter um índice leve de Pokémon (nome, ID extraído da URL validada). Definir explicitamente a política de catálogo: por padrão exibir espécies em sua variedade padrão; se incluir formas alternativas, garantir consistência dos filtros e detalhes e documentar. Para catálogo de espécies, considerar /pokemon-species como índice e resolver a variedade is_default; não presumir que todo ID de espécie é ID de Pokémon sem validar a política. Evitar milhares de chamadas para montar o índice: usar listas REST e interseções por identificadores compatíveis; documentar limitações da estratégia escolhida. Não usar dados hardcoded para representar o catálogo.

Pipeline: índice -> normalização da consulta -> interseção dos filtros -> ordenação numérica estável -> paginação -> detalhes apenas dos itens visíveis. Busca numérica exata (aceitar zeros à esquerda), textual case-insensitive, trim e busca parcial se implementada. Paginação sugerida: 24 por página, configurável em constante. Resolver filtros globalmente, não sobre cards carregados. Garantir que mudanças rápidas não exibam respostas antigas como atuais.

Centralizar fetch, validação de response.ok, mensagens de erro e tipos de contratos usados. Usar AbortSignal quando aplicável, cache com query keys completas e estáveis, concorrência limitada e retry moderado. Evitar fetch de detalhes de todo catálogo, loops de requisições e chamadas duplicadas. Não usar GraphQL, proxies externos ou serviços adicionais sem necessidade. Usar artwork oficial quando disponível, fallback para sprite e placeholder local se ausente. Seguir URLs retornadas pela API quando apropriado. Para descrição, preferir português se existir, fallback inglês e indicação do idioma quando útil; normalizar quebras e caracteres de controle, sem inventar tradução. Tratar evolution_chain nula, sprites nulos e falhas parciais.

## 5. Arquitetura e código
Estrutura sugerida (adaptar ao projeto existente):
```
src/
  app/                 # layout, catálogo, pokemon/[id], favoritos
  components/          # cards, filtros, paginação, feedback, evolução
  services/            # cliente REST e funções PokéAPI
  hooks/               # queries, debounce, favoritos
  providers/           # QueryClient e contextos necessários
  types/               # contratos da API e modelos usados pela UI
  utils/               # funções puras, filtros, formatação
  constants/           # configuração e tokens de domínio
```
Preferir componentes pequenos e coesos; Server Components por padrão quando adequado, Client Components para interatividade. Não adicionar abstrações antecipadas. Tipagem strict, evitar any, nomes claros em inglês, funções puras para transformações. Comentários explicam decisões, não sintaxe óbvia. Usar query cache para estado remoto e URL/estado local para controles; não duplicar fontes de verdade. Tratar Suspense e requisitos de build do Next quando usar useSearchParams. Não acessar localStorage durante SSR. Configurar imagens remotas quando usar next/image. Usar variáveis de ambiente apenas se necessário; nunca commitar credenciais.

## 6. UI/UX e acessibilidade
Interface mobile-first em português brasileiro, mantendo nomes oficiais de Pokémon. Estética moderna, limpa e consistente; cores suaves por tipo, texto sempre legível, tipografia e espaçamento coerentes. Header, busca, filtros, contador de resultados, grid responsivo, paginação e estados vazios claros. Cards com tamanho estável, imagem, #ID, nome e badges de tipos. Detalhes com descrição, tipos, cadeia evolutiva navegável; stats são opcionais. Favoritos (se implementados) não devem disparar navegação do card ao clicar. Evitar links e botões aninhados.
- HTML semântico, labels visíveis ou acessíveis, alt apropriado, foco visível, navegação por teclado, contraste suficiente e não depender só de cor.
- Se modal: nome acessível, foco contido e restaurado, Escape e scroll adequado. Preferir rota de detalhes para compartilhamento e simplicidade.
- Skeletons com dimensões estáveis, aria-busy quando apropriado, mensagens de erro/vazio claras e botão de tentar novamente/limpar filtros.
- Respeitar prefers-reduced-motion. Testar larguras aproximadas 320, 375, 768 e 1440 px; sem overflow horizontal ou controles inacessíveis.

## 7. Testes e verificação
Criar scripts coerentes com a stack: npm run lint, npm run typecheck, npm test (modo não interativo) e npm run build. Executar os disponíveis após alterações significativas e todos antes da entrega. Ajustar comandos às versões instaladas. Não afirmar que passaram sem executar. Se ambiente impedir teste, registrar comando e erro.
Cobertura prioritária:
- Normalização, busca parcial/exata numérica, filtros combinados e paginação (incluindo última página, zero resultados e reset).
- Cadeia de evolução recursiva, ramificada e sem evolução; fallback de descrição/imagem.
- Falha REST, carregamento e vazio; usar mocks apenas em testes.
- Favoritos persistidos e URL (se implementados).
- Verificação manual: celular/desktop, teclado, reload, voltar/avançar, filtros rápidos, detalhe por URL direta, offline/erro, link do deploy e console sem erros relevantes.

## 8. Documentação e entrega
README em português com descrição, tecnologias e razões, pré-requisitos e instalação (npm ci quando houver lockfile), execução local, scripts de teste/build, funcionalidades realmente implementadas, arquitetura e estratégia REST, decisões e dificuldades reais, limitações conhecidas, screenshots opcionais e URL real do deploy. Não inventar dificuldades, resultados ou URL. Usar placeholder explícito até publicação confirmada.
Deploy Vercel: build local aprovado, configuração adequada, verificar produção e navegação direta, atualizar README com URL real. Solicitar autorização antes de ações externas. Garantir repositório público e link acessível sem login antes do envio. Enviar somente link do GitHub respondendo ao e-mail original. Commits após o prazo são desconsiderados.

## 9. Etapas e versionamento
1. Fundação: inspecionar ambiente, iniciar projeto se necessário, configurar stack e arquitetura, cliente REST, layout inicial.
2. Catálogo: cards, paginação, busca, filtros e estados.
3. Detalhes: descrição, evolução, navegação; validar todos P0.
4. Diferenciais: URL, debounce, favoritos, geração conforme tempo.
5. Qualidade: testes, acessibilidade, performance, revisão visual, README, build e deploy autorizado.
6. Entrega: validar produção e GitHub público, revisar README e preparar link.
Priorizar P0 e deploy cedo; se prazo apertar, cortar opcionais, não requisitos obrigatórios.
Sugerir commits pequenos e reais seguindo Conventional Commits, por exemplo `feat: implement pokemon catalog`, `fix: reset page on filter change`, `test: cover combined filters`, `docs: document setup and deployment`. Não falsificar histórico. Não commitar ou fazer push automaticamente sem autorização do usuário.

## 10. Diretriz permanente de produto
O PokéMERX é prioritariamente uma aplicação web de consulta de Pokémon para um desafio técnico Frontend da MERX Energia, não um emulador. A inspiração nos jogos clássicos de Pokémon no catálogo é estética. A Arena recreativa, solicitada em etapa posterior, é uma exceção isolada e não altera os requisitos principais. Priorizar simplicidade, usabilidade, acessibilidade, responsividade, performance, qualidade de código e cumprimento integral dos requisitos do desafio. Não ampliar mecânicas de jogo, controles simulados, sistemas de progressão ou sons sem solicitação explícita. Em caso de conflito entre estética retrô e usabilidade, priorizar a usabilidade.

## 11. Forma de trabalho do agente
Trabalhar incrementalmente na etapa solicitada, sem avançar para toda a aplicação de uma vez. Fazer escolhas técnicas reversíveis e justificar decisões relevantes. Antes de alterações grandes, apresentar plano curto; não bloquear em detalhes triviais. Após cada etapa, informar: implementação, arquivos alterados, decisões e motivos, verificações efetivamente executadas e resultados, riscos/pendências, sugestão de commit e conceitos que o candidato deve saber explicar. Atualizar documentação quando comportamento mudar. Não esconder erros, simular execução ou declarar funcionalidades incompletas como concluídas. Priorizar código compreensível e manutenção sobre complexidade ornamental.

## 12. Controle de versionamento e autorização
- Nunca executar git commit, git push, git pull, git fetch, git merge ou git rebase sem autorização explícita do usuário.
- Nunca utilizar force push, criar commits automaticamente ao concluir uma tarefa ou fragmentar alterações em diversos commits sem autorização.
- Não realizar deploy sem autorização.
- Ao concluir uma tarefa, apresentar as alterações locais e aguardar autorização para publicação. Sugerir mensagens de commit quando pertinente, sem executá-los.

## 13. Controle de escopo
- Preservar funcionalidades e decisões visuais já aprovadas. Não implementar funcionalidades futuras sem solicitação.
- O PokéMERX é prioritariamente uma aplicação web de consulta de Pokémon. Priorizar simplicidade, performance, responsividade e usabilidade.
- Considerar notebooks com zoom de 100% como referência importante para o layout.

## 14. Escopo já autorizado em etapas posteriores
- A coleção compacta de favoritos e a Arena recreativa foram implementadas localmente por solicitação específica. Não ampliar essas áreas sem nova solicitação.
