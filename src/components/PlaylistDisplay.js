// src/components/PlaylistDisplay.js
'use client';

import TrackCard from './TrackCard';

// Panel central: muestra la playlist generada, acciones (refresh/añadir/guardar) y un resumen básico (popularidad y rango de años).
export default function PlaylistDisplay({
  tracks = [],
  favoriteIds = [],
  onToggleFavorite,
  onRemove,
  onRefresh,
  onAddMore,
  onSaveToSpotify,
  isLoading = false,
  hasSeeds = false,
  savingToSpotify = false,
  saveMessage = '',
}) {
  const count = tracks.length;

  // Estadísticas básicas de la playlist
  // Se calcula a partir de campos de Spotify: track.popularity y album.release_date.
  let avgPopularity = null;
  let minYear = null;
  let maxYear = null;

  if (tracks.length > 0) {
    let popSum = 0;
    let popCount = 0;

    tracks.forEach((t) => {
      const pop = typeof t.popularity === 'number' ? t.popularity : null;
      if (pop !== null) {
        popSum += pop;
        popCount += 1;
      }

      const yearStr = t.album?.release_date?.slice(0, 4);
      const yearNum = yearStr ? parseInt(yearStr, 10) : null;
      if (yearNum) {
        if (minYear === null || yearNum < minYear) minYear = yearNum;
        if (maxYear === null || yearNum > maxYear) maxYear = yearNum;
      }
    });

    if (popCount > 0) {
      avgPopularity = Math.round(popSum / popCount);
    }
  }

  return (
    <div className="border border-neutral-800 rounded-2xl p-4 bg-neutral-900/60 h-full flex flex-col">
      <header className="flex items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold">Playlist generada</h3>
          <p className="text-xs text-neutral-400">
            {count === 0
              ? 'Aún no hay canciones generadas.'
              : `${count} canciones en la playlist.`}
          </p>
        </div>

        {/* Acciones de playlist: regenerar, añadir más tracks (sin duplicados en el padre) y guardar en la cuenta del usuario.*/}
        <div className="flex flex-col items-end gap-1">
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading || !hasSeeds}
              className="px-2 py-1 rounded-full text-[11px] border border-neutral-700 hover:border-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Refrescar
            </button>
            <button
              type="button"
              onClick={onAddMore}
              disabled={isLoading || !hasSeeds}
              className="px-2 py-1 rounded-full text-[11px] border border-neutral-700 hover:border-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Añadir más
            </button>
            <button
              type="button"
              onClick={onSaveToSpotify}
              disabled={isLoading || savingToSpotify || tracks.length === 0}
              className="px-3 py-1 rounded-full text-[11px] border border-emerald-500/80 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {savingToSpotify ? 'Guardando…' : 'Guardar en Spotify'}
            </button>
          </div>
          {isLoading && (
            <span className="text-[11px] text-neutral-400">
              Generando playlist…
            </span>
          )}
        </div>
      </header>

      {/* Mensaje de guardado */}
      {saveMessage && (
        <p className="text-[11px] text-neutral-300 mb-2">{saveMessage}</p>
      )}

      {/* Estadísticas */}
      {tracks.length > 0 && (
        <div className="text-[11px] text-neutral-400 mb-2 flex flex-wrap gap-2">
          {avgPopularity !== null && (
            <span>Popularidad media: {avgPopularity}/100</span>
          )}
          {minYear !== null && maxYear !== null && (
            <span>
              Años: {minYear === maxYear ? minYear : `${minYear}–${maxYear}`}
            </span>
          )}
        </div>
      )}

      {/* Contenido */}
      {count === 0 && !isLoading && (
        <p className="text-sm text-neutral-400">
          Selecciona géneros, artistas o canciones en los widgets de la
          izquierda y pulsa &quot;Generar playlist&quot;.
        </p>
      )}

      <div className="space-y-3 max-h-[480px] overflow-y-auto mt-1">
        
        {/* Render de cada track con controles de favorito/eliminar (estado gestionado en el Dashboard) */}
        {tracks.map((track) => (
          <TrackCard
            key={track.id}
            track={track}
            isFavorite={favoriteIds.includes(track.id)}
            onToggleFavorite={onToggleFavorite}
            onRemove={onRemove}
          />
        ))}
      </div>
    </div>
  );
}
