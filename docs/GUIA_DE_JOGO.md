# Guia de uso do PokéMERX

O PokéMERX é uma Pokédex não oficial para consultar Pokémon. A Arena é uma simulação recreativa opcional. Os dados dos Pokémon vêm da PokéAPI; seu nome, favoritos, equipe e resultados ficam apenas neste navegador.

## Comece pela navegação

Na **Início**, informe um nome de treinador ou continue sem nome. Use o menu lateral para abrir **Pokédex**, **Favoritos**, **Arena** e **Sobre**. Em telas maiores, o botão no topo do menu minimiza ou expande a sidebar. Em telas pequenas, a navegação aparece compacta. A saudação no cabeçalho abre o cartão do treinador.

## Consulte a Pokédex

1. Percorra os cards em ordem numérica e use a paginação para avançar. São 8 Pokémon por página em desktop/tablet e 4 no celular. A quantidade de resultados muda com a busca e os filtros.
2. Busque parte de um nome, como `char`, ou um número exato, como `25`, `025` ou `#025`. A busca espera uma breve pausa na digitação.
3. Combine **tipo** e **geração**. A busca e os dois filtros atuam juntos no catálogo inteiro, antes da paginação. Use **Limpar filtros** para voltar ao catálogo completo.
4. Selecione um card para abrir a ficha. Ela mostra tipos, medidas, habilidades, atributos e descrição da espécie. Na aba **Evolução**, percorra a cadeia e selecione outra espécie; cadeias ramificadas também aparecem. A PokéAPI nem sempre fornece descrição em português: nesses casos, a ficha indica quando usa o texto original em inglês.

**Atributos:** HP representa os pontos de vida. Ataque e Defesa participam dos golpes físicos; Ataque especial e Defesa especial, dos golpes especiais. Velocidade influencia a ordem de ação na Arena. Tipos indicam vantagens, resistências e imunidades; um Pokémon pode ter dois tipos.

## Organize seus favoritos

Use a estrela no card ou na ficha para adicionar ou remover um Pokémon. A página **Favoritos** reúne os sprites em ordem numérica, com até 24 por página em desktop/tablet e 4 no celular; permite selecionar uma ficha e oferece a aba **Ataques**. Nela, escolha um grupo de versões para ver movimentos e como eram aprendidos. Poder, precisão, PP, tipo e categoria apresentados vêm do endpoint atual de movimentos da PokéAPI.

Favoritos permanecem salvos neste navegador. Não há conta nem sincronização com outros dispositivos.

## Monte uma equipe e experimente a Arena

No cartão do treinador ou na preparação da Arena, selecione **três favoritos distintos**. Na Arena, percorra a coleção com 12 Pokémon por página em desktop/tablet ou 4 no celular; a equipe permanece selecionada ao mudar de página. Se remover um integrante dos favoritos, a vaga da equipe é liberada; complete a equipe antes de iniciar outra batalha.

Na Arena, escolha uma dificuldade disponível e inicie o confronto. Cada equipe tem três Pokémon. Em cada turno, escolha um ataque; o adversário responde conforme a dificuldade. **HP** diminui com o dano e **PP** indica quantas vezes um ataque ainda pode ser usado. Você pode trocar o Pokémon ativo; a troca normalmente consome um turno. Se o integrante ativo não puder continuar, escolha outro disponível. Ao fim, é possível repetir o confronto ou alterar a equipe.

As dificuldades são **Fácil**, **Normal**, **Difícil** e **Mestre**. A primeira vitória em cada uma concede, respectivamente, Boulder, Zephyr, Stone e Coal Badge e libera a dificuldade seguinte. Derrotas não concedem insígnias; vitórias repetidas não duplicam conquistas. O cartão mostra vitórias, derrotas e insígnias. A Arena usa regras simplificadas; não reproduz integralmente os jogos oficiais.

Ao tentar sair de uma batalha em andamento pelo botão, pela navegação interna ou pelo botão Voltar, confirme se deseja abandoná-la. **Continuar batalha** preserva o confronto; **Abandonar batalha** descarta apenas o progresso daquele confronto. Ao fechar ou atualizar a aba durante uma batalha, o navegador pode exibir sua própria confirmação.

## Personalize o cartão do treinador

Abra a saudação no cabeçalho para mudar seu nome e avatar, escolher o tema visual **Valor**, **Mystic** ou **Instinct**, consultar a equipe e acompanhar as conquistas. O tema muda apenas a aparência; não altera os dados ou a força dos Pokémon. Todo esse progresso é guardado no armazenamento local do navegador. Limpar os dados do site no navegador apaga essas preferências.

Se uma consulta falhar, use **Tentar novamente**. Caso a busca não encontre resultados, ajuste os termos ou limpe os filtros. Para uma explicação curta dentro da própria aplicação, abra **Sobre**.
