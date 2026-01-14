// src/components/TrackCard.js
'use client';

import { useEffect, useRef, useState } from 'react';

// Tarjeta de track: muestra info básica (artista/año/duración/popularidad) y acciones (favorito, eliminar y preview).
export default function TrackCard({
  track,
  isFavorite = false,
  onToggleFavorite,
  onRemove,
}) {
  if (!track) return null;

  const image =
    track.album?.images?.[2]?.url ||
    track.album?.images?.[1]?.url ||
    track.album?.images?.[0]?.url ||
    null;

  const artists = track.artists?.map((a) => a.name).join(', ') || '';
  const year = track.album?.release_date
    ? track.album.release_date.slice(0, 4)
    : 'N/A';

  // Formatea duration_ms (Spotify) a mm:ss para mostrarlo en la UI.
  const formatDuration = (ms) => {
    const totalSeconds = Math.floor((ms || 0) / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const duration =
    typeof track.duration_ms === 'number' ? formatDuration(track.duration_ms) : null;

  const hasPreview = !!track.preview_url;
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleTogglePreview = () => {
    if (!audioRef.current || !hasPreview) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      const playPromise = audioRef.current.play();
      if (playPromise?.catch) {
        playPromise.catch((e) => {
          console.error('Error reproduciendo preview', e);
        });
      }
      setIsPlaying(true);
    }
  };

  // Reset estado cuando el audio termina o se pausa
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => setIsPlaying(false);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
    };
  }, []);

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-neutral-900 border border-neutral-800 px-3 py-2 text-sm">
      <div className="flex items-center gap-3">
        {image && (
          <img
            src={image}
            alt={track.name}
            className="w-10 h-10 rounded object-cover flex-shrink-0"
          />
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-medium">{track.name}</p>
            <div className="flex items-center gap-2 text-[10px] text-neutral-500">
              <span>{year}</span>
              {duration ? <span>• {duration}</span> : null}
            </div>
          </div>
          <p className="truncate text-xs text-neutral-400">{artists}</p>
          <p className="text-[10px] text-neutral-500 mt-0.5">
            Popularidad: {track.popularity ?? '-'}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1 ml-2">
          {/* Botón favorito */}
          <button
            type="button"
            onClick={() => onToggleFavorite && onToggleFavorite(track)}
            className={`text-lg leading-none ${
              isFavorite
                ? 'text-yellow-400'
                : 'text-neutral-500 hover:text-yellow-400'
            }`}
            title={isFavorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
          >
            {isFavorite ? '★' : '☆'}
          </button>

          {/* Botón eliminar */}
          <button
            type="button"
            onClick={() => onRemove && onRemove(track.id)}
            className="text-[11px] px-2 py-0.5 rounded-full border border-red-500/60 text-red-300 hover:bg-red-500/10"
          >
            Eliminar
          </button>
        </div>
      </div>

      {/* Preview de 30s (si existe preview_url) */}
      {hasPreview && (
        <div className="flex items-center gap-2 text-[11px] text-neutral-300">
          <button
            type="button"
            onClick={handleTogglePreview}
            className="px-2 py-1 rounded-full border border-neutral-600 hover:border-emerald-500 hover:text-emerald-300 transition"
          >
            {isPlaying ? '⏸️ Pausar preview' : '▶️ Preview 30s'}
          </button>
          <audio ref={audioRef} src={track.preview_url} />
        </div>
      )}
    </div>
  );
}