import {
  Award,
  BookOpen,
  GitBranch,
  Search,
  Shield,
  Swords,
} from 'lucide-react';
import Link from 'next/link';

export default function AboutPage() {
  return (
    <section className="home-panel about-panel" aria-labelledby="about-title">
      <div className="home-dialog about-dialog">
        <p className="section-eyebrow">Sobre o projeto</p>
        <h1 id="about-title">PokéMERX</h1>
        <p>
          Pokédex não oficial criada para o desafio técnico Frontend da MERX
          Energia 2026. O catálogo se inspira visualmente nos jogos clássicos; a
          Arena é uma simulação recreativa separada. Os dados vêm da PokéAPI
          REST.
        </p>
        <h2 className="mini-guide-title">Mini guia</h2>
        <div className="mini-guide">
          <details open>
            <summary>
              <BookOpen size={18} aria-hidden="true" /> Pokédex e busca
            </summary>
            <p>
              Explore os cards por número. Selecione um Pokémon para abrir
              descrição, tipos, atributos e evolução.
            </p>
            <p>
              <Search size={15} aria-hidden="true" /> Busque parte do nome ou o
              número exato, como <strong>#025</strong>. Combine até dois tipos e
              geração; a paginação acompanha os filtros.
            </p>
          </details>
          <details>
            <summary>
              <Shield size={18} aria-hidden="true" /> Tipos e atributos
            </summary>
            <p>
              Os tipos identificam afinidades. Por exemplo, Água é forte contra
              Fogo; imunidades e tipos duplos também mudam a efetividade.
            </p>
            <p>
              <strong>HP</strong> é resistência; <strong>Ataque</strong> e{' '}
              <strong>Defesa</strong> afetam golpes físicos;{' '}
              <strong>Ataque especial</strong> e{' '}
              <strong>Defesa especial</strong> afetam golpes especiais;{' '}
              <strong>Velocidade</strong> influencia quem age primeiro na Arena.
            </p>
          </details>
          <details>
            <summary>
              <GitBranch size={18} aria-hidden="true" /> Evoluções e favoritos
            </summary>
            <p>
              A ficha mostra a cadeia completa, inclusive ramificações e
              condições quando a API informa. Selecione uma evolução para ver
              sua ficha.
            </p>
            <p>
              Use a estrela no card ou na ficha para salvar um favorito. A
              coleção fica disponível na página{' '}
              <Link href="/favorites">Favoritos</Link>.
            </p>
          </details>
          <details>
            <summary>
              <Swords size={18} aria-hidden="true" /> Equipe e Arena
            </summary>
            <p>
              Escolha três favoritos distintos no{' '}
              <Link href="/profile">perfil</Link> ou na Arena. A equipe
              permanece salva neste navegador.
            </p>
            <p>
              A Arena é uma simulação opcional: escolha uma dificuldade
              liberada, use ataques reais e troque o Pokémon ativo quando
              precisar. Cada integrante mantém seu HP e PP durante a batalha.
            </p>
          </details>
          <details>
            <summary>
              <Award size={18} aria-hidden="true" /> Insígnias
            </summary>
            <p>
              A primeira vitória em cada dificuldade concede uma insígnia:
              Boulder, Zephyr, Stone e Coal, nesta ordem. Derrotas não concedem
              insígnias. Veja as conquistas no perfil.
            </p>
          </details>
        </div>
        <Link className="button button--primary" href="/pokedex">
          Explorar Pokédex
        </Link>
      </div>
    </section>
  );
}
