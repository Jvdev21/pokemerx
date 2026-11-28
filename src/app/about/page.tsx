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
        <Link className="button button--primary" href="/pokedex">
          Explorar Pokédex
        </Link>
      </div>
    </section>
  );
}
