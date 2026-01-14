// src/components/widgets/ArtistWidget.js
'use client';

import { useEffect, useState } from 'react';
import { searchArtists } from '@/lib/spotify';


// Widget de artistas: busca en Spotify y permite seleccionar hasta 5 "artist seeds" para generar la playlist.
export default function ArtistWidget({ selectedItems = [], onSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Búsqueda con "debounce": evita llamar a la API en cada tecla y reduce rate limit.
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults([]);
      setLoading(false);
      setError('');
      return;
    }

    setLoading(true);
    setError('');

    const timeoutId = setTimeout(async () => {
      try {
        const artists = await searchArtists(query, 10);
        setResults(artists || []);
      } catch (err) {
        console.error(err);
        setError('Error buscando artistas en Spotify');
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(timeoutId);
  }, [query]);

  // Limitamos a 5 para mantener la UX y porque Spotify/recomendaciones suelen trabajar mejor con pocos seeds.
  const toggleArtist = (artist) => {
    if (!onSelect) return;

    const exists = selectedItems.some((a) => a.id === artist.id);

    if (exists) {
      onSelect(selectedItems.filter((a) => a.id !== artist.id));
    } else {
      
      if (selectedItems.length >= 5) {
        return;
      }
      onSelect([...selectedItems, artist]);
    }
  };

  const isSelected = (artistId) =>
    selectedItems.some((a) => a.id === artistId);

  return (
    <section className="rounded-2xl bg-neutral-900/80 border border-neutral-800 p-4 flex flex-col gap-3">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">🎤 Artists</h3>
          <p className="text-xs text-neutral-400">
            Busca y selecciona hasta 5 artistas favoritos.
          </p>
        </div>
        <span className="text-[11px] text-neutral-400">
          {selectedItems.length} / 5
        </span>
      </header>

      <input
        type="text"
        placeholder="Buscar artista..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full rounded-md bg-neutral-900 border border-neutral-700 text-sm px-3 py-2 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
      />

      {loading && (
        <p className="text-xs text-neutral-400">Buscando artistas...</p>
      )}
      {error && <p className="text-xs text-red-400">{error}</p>}

      <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
        {results.map((artist) => {
          const image =
            artist.images?.[2]?.url ||
            artist.images?.[1]?.url ||
            artist.images?.[0]?.url ||
            null;
          const active = isSelected(artist.id);

          return (
            <button
              key={artist.id}
              type="button"
              onClick={() => toggleArtist(artist)}
              className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg border text-left text-xs transition ${
                active
                  ? 'bg-emerald-500/10 border-emerald-400'
                  : 'bg-neutral-900 border-neutral-700 hover:border-emerald-500'
              }`}
            >
              {image && (
                <img
                  src={image}
                  alt={artist.name}
                  className="w-8 h-8 rounded-full object-cover"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="truncate font-medium text-[13px]">
                  {artist.name}
                </p>
                {artist.followers?.total && (
                  <p className="text-[10px] text-neutral-400 truncate">
                    Followers: {artist.followers.total.toLocaleString()}
                  </p>
                )}
              </div>
            </button>
          );
        })}

        {!loading && !error && query && results.length === 0 && (
          <p className="text-xs text-neutral-500">
            No se han encontrado artistas para &quot;{query}&quot;.
          </p>
        )}
      </div>

      {selectedItems.length > 0 && (
        <div className="border-t border-neutral-800 pt-2 mt-1">
          <p className="text-[11px] text-neutral-400 mb-1">
            Artistas seleccionados:
          </p>
          <div className="flex flex-wrap gap-1">
            {selectedItems.map((artist) => (
              <span
                key={artist.id}
                className="px-2 py-1 rounded-full bg-emerald-500/10 border border-emerald-400 text-[10px]"
              >
                {artist.name}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
