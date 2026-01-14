// src/components/widgets/TrackWidget.js
'use client';

import { useEffect, useState } from 'react';
import { searchTracks } from '@/lib/spotify';

// Widget de tracks: busca canciones en Spotify y permite seleccionarlas como "seeds" o favoritas para generar la playlist.
export default function TrackWidget({ selectedItems = [], onSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Debounce de búsqueda: evita llamadas a la API por cada pulsación y reduce rate limit.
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
        const tracks = await searchTracks(query, 10);
        setResults(tracks || []);
      } catch (err) {
        console.error(err);
        setError('Error buscando canciones en Spotify');
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(timeoutId);
  }, [query]);

  // Toggle de selección: añade/quita la canción del array selectedItems y notifica al padre vía onSelect.
  const toggleTrack = (track) => {
    if (!onSelect) return;

    const exists = selectedItems.some((t) => t.id === track.id);
    if (exists) {
      onSelect(selectedItems.filter((t) => t.id !== track.id));
    } else {
      onSelect([...selectedItems, track]);
    }
  };

  const isSelected = (trackId) =>
    selectedItems.some((t) => t.id === trackId);

  return (
    <section className="rounded-2xl bg-neutral-900/80 border border-neutral-800 p-4 flex flex-col gap-3">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">🎵 Tracks</h3>
          <p className="text-xs text-neutral-400">
            Busca canciones y añádelas como favoritas para la playlist.
          </p>
        </div>
        <span className="text-[11px] text-neutral-400">
          {selectedItems.length} seleccionadas
        </span>
      </header>

      <input
        type="text"
        placeholder="Buscar canción..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full rounded-md bg-neutral-900 border border-neutral-700 text-sm px-3 py-2 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
      />

      {loading && (
        <p className="text-xs text-neutral-400">Buscando canciones...</p>
      )}
      {error && <p className="text-xs text-red-400">{error}</p>}

      <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
        {results.map((track) => {
          const image =
            track.album?.images?.[2]?.url ||
            track.album?.images?.[1]?.url ||
            track.album?.images?.[0]?.url ||
            null;
          const artists =
            track.artists?.map((a) => a.name).join(', ') || '';
          const active = isSelected(track.id);

          return (
            <button
              key={track.id}
              type="button"
              onClick={() => toggleTrack(track)}
              className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg border text-left text-xs transition ${
                active
                  ? 'bg-emerald-500/10 border-emerald-400'
                  : 'bg-neutral-900 border-neutral-700 hover:border-emerald-500'
              }`}
            >
              {image && (
                <img
                  src={image}
                  alt={track.name}
                  className="w-8 h-8 rounded object-cover"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="truncate font-medium text-[13px]">
                  {track.name}
                </p>
                <p className="truncate text-[10px] text-neutral-400">
                  {artists}
                </p>
              </div>
            </button>
          );
        })}

        {!loading && !error && query && results.length === 0 && (
          <p className="text-xs text-neutral-500">
            No se han encontrado canciones para &quot;{query}&quot;.
          </p>
        )}
      </div>

      {selectedItems.length > 0 && (
        <div className="border-t border-neutral-800 pt-2 mt-1">
          <p className="text-[11px] text-neutral-400 mb-1">
            Canciones seleccionadas:
          </p>
          <div className="flex flex-wrap gap-1">
            {selectedItems.map((track) => (
              <span
                key={track.id}
                className="px-2 py-1 rounded-full bg-emerald-500/10 border border-emerald-400 text-[10px]"
              >
                {track.name}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
