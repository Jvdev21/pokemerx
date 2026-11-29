import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import {
  PreferencesProvider,
  usePreferences,
} from '@/features/profile/preferences';
import {
  normalizeTeamIds,
  parseTrainerProfile,
  recordBattle,
  unlockedDifficulties,
} from '@/features/profile/trainer-profile';

function ProfileHarness() {
  const profile = usePreferences();
  return (
    <div>
      <span>{profile.ready ? 'pronto' : 'carregando'}</span>
      <span data-testid="avatar">{profile.avatar}</span>
      <span data-testid="theme">{profile.theme}</span>
      <span data-testid="team">{profile.teamIds.join(',')}</span>
      <span data-testid="record">
        {profile.arenaWins}/{profile.arenaLosses}
      </span>
      <span data-testid="badges">{profile.badges.join(',')}</span>
      <span data-testid="unlocked">{profile.unlocked.join(',')}</span>
      <span data-testid="name">{profile.trainerName ?? ''}</span>
      <button onClick={() => profile.saveTrainerName('  João  Silva ')}>
        Nome
      </button>
      <button onClick={() => profile.saveAvatar('blue')}>Avatar</button>
      <button onClick={() => profile.saveTheme('valor')}>Tema Valor</button>
      {[1, 2, 3, 4].map((id) => (
        <button key={id} onClick={() => profile.toggleTeamPokemon(id)}>
          Equipe {id}
        </button>
      ))}
      <button onClick={() => profile.toggleFavorite(2)}>Favorito 2</button>
      <button onClick={() => profile.recordArenaResult('easy', 'won')}>
        Vitória Fácil
      </button>
      <button onClick={() => profile.recordArenaResult('normal', 'lost')}>
        Derrota Normal
      </button>
    </div>
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

test('perfil sanitiza equipe, avatar e progresso anterior sem inventar vitórias', () => {
  expect(normalizeTeamIds([1, 1, 2, 99, -1, 3, 4], [1, 2, 3, 4])).toEqual([
    1, 2, 3,
  ]);
  expect(parseTrainerProfile(null, [1, 2], '["easy","normal"]')).toMatchObject({
    wins: 1,
    badges: ['easy'],
  });
  expect(
    parseTrainerProfile(
      '{"avatar":"invalid","teamIds":[1,1,99],"wins":-2,"losses":"4","badges":["hard"]}',
      [1],
    ),
  ).toMatchObject({
    avatar: 'red',
    theme: 'mystic',
    teamIds: [1],
    wins: 0,
    losses: 0,
    badges: [],
  });
});

test('vitórias, derrotas, insígnias e dificuldades seguem uma única progressão', () => {
  const initial = parseTrainerProfile(null, []);
  const first = recordBattle(initial, 'easy', 'won');
  expect(first).toMatchObject({ wins: 1, losses: 0, badges: ['easy'] });
  expect(unlockedDifficulties(first)).toEqual(['easy', 'normal']);
  const repeat = recordBattle(first, 'easy', 'won');
  expect(repeat).toMatchObject({ wins: 2, badges: ['easy'] });
  const loss = recordBattle(repeat, 'normal', 'lost');
  expect(loss).toMatchObject({ wins: 2, losses: 1, badges: ['easy'] });
  expect(recordBattle(loss, 'master', 'won')).toBe(loss);
  const normal = recordBattle(loss, 'normal', 'won');
  expect(unlockedDifficulties(normal)).toEqual(['easy', 'normal', 'hard']);
  const hard = recordBattle(normal, 'hard', 'won');
  expect(unlockedDifficulties(hard)).toEqual([
    'easy',
    'normal',
    'hard',
    'master',
  ]);
  const master = recordBattle(hard, 'master', 'won');
  expect(master.badges).toEqual(['easy', 'normal', 'hard', 'master']);
});

test('persiste nome, avatar, equipe e registro; remover favorito atualiza a equipe', async () => {
  localStorage.setItem('pokemerx.favorites', '[1,2,3,4]');
  render(
    <PreferencesProvider>
      <ProfileHarness />
    </PreferencesProvider>,
  );
  await screen.findByText('pronto');
  fireEvent.click(screen.getByRole('button', { name: 'Nome' }));
  fireEvent.click(screen.getByRole('button', { name: 'Avatar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Tema Valor' }));
  for (const id of [1, 2, 3])
    fireEvent.click(screen.getByRole('button', { name: `Equipe ${id}` }));
  expect(screen.getByTestId('team')).toHaveTextContent('1,2,3');
  fireEvent.click(screen.getByRole('button', { name: 'Equipe 4' }));
  expect(screen.getByTestId('team')).toHaveTextContent('1,2,3');
  fireEvent.click(screen.getByRole('button', { name: 'Vitória Fácil' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vitória Fácil' }));
  fireEvent.click(screen.getByRole('button', { name: 'Derrota Normal' }));
  fireEvent.click(screen.getByRole('button', { name: 'Favorito 2' }));
  await waitFor(() =>
    expect(screen.getByTestId('team')).toHaveTextContent('1,3'),
  );
  await waitFor(() =>
    expect(
      JSON.parse(localStorage.getItem('pokemerx.profile') ?? '{}'),
    ).toMatchObject({
      avatar: 'blue',
      theme: 'valor',
      teamIds: [1, 3],
      wins: 2,
      losses: 1,
      badges: ['easy'],
    }),
  );
  expect(screen.getByTestId('name')).toHaveTextContent('João Silva');
  cleanup();
  render(
    <PreferencesProvider>
      <ProfileHarness />
    </PreferencesProvider>,
  );
  await screen.findByText('pronto');
  expect(screen.getByTestId('avatar')).toHaveTextContent('blue');
  expect(screen.getByTestId('theme')).toHaveTextContent('valor');
  expect(screen.getByTestId('team')).toHaveTextContent('1,3');
  expect(screen.getByTestId('record')).toHaveTextContent('2/1');
  expect(screen.getByTestId('badges')).toHaveTextContent('easy');
  expect(screen.getByTestId('unlocked')).toHaveTextContent('easy,normal');
});
