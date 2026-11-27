import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  listAllPokeApiResources,
  PokeApiError,
  pokeApi,
  requestPokeApi,
} from '@/services/poke-api';

afterEach(() => vi.unstubAllGlobals());

describe('cliente PokéAPI', () => {
  test('usa a URL base e retorna JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 1, name: 'bulbasaur' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(pokeApi.pokemon(1)).resolves.toMatchObject({
      name: 'bulbasaur',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      new URL('https://pokeapi.co/api/v2/pokemon/1/'),
      { signal: undefined },
    );
  });

  test('expõe o status de respostas HTTP inválidas', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 404 }),
    );

    await expect(pokeApi.pokemon('missing')).rejects.toMatchObject({
      name: 'PokeApiError',
      status: 404,
    });
  });

  test('converte falhas de rede em mensagem utilizável', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

    await expect(listAllPokeApiResources('type')).rejects.toThrow(
      'Não foi possível conectar à PokéAPI.',
    );
  });

  test('preserva cancelamento e bloqueia URLs externas', async () => {
    const controller = new AbortController();
    controller.abort();
    const abortError = new DOMException('Aborted', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));

    await expect(pokeApi.pokemon(1, controller.signal)).rejects.toBe(
      abortError,
    );
    await expect(requestPokeApi('https://example.com/')).rejects.toBeInstanceOf(
      PokeApiError,
    );
  });

  test('preserva cancelamento durante a leitura da resposta', async () => {
    const controller = new AbortController();
    const abortError = new DOMException('Aborted', 'AbortError');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => {
          controller.abort();
          throw abortError;
        },
      }),
    );

    await expect(pokeApi.pokemon(1, controller.signal)).rejects.toBe(
      abortError,
    );
  });
});
