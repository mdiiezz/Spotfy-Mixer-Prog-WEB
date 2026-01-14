// src/app/dashboard/page.js
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';

import GenreWidget from '@/components/widgets/GenreWidget';
import ArtistWidget from '@/components/widgets/ArtistWidget';
import TrackWidget from '@/components/widgets/TrackWidget';
import DecadeWidget from '@/components/widgets/DecadeWidget';
import MoodWidget from '@/components/widgets/MoodWidget';
import PopularityWidget from '@/components/widgets/PopularityWidget';

import PlaylistDisplay from '@/components/PlaylistDisplay';
import { generatePlaylist, savePlaylistOnSpotify } from '@/lib/spotify';


/*
  Dashboard principal (Client Component): gestiona estado de widgets, localStorage y llamadas a Spotify.
  Es "use client" porque usa hooks, router y localStorage.
*/
export default function DashboardPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Preferencias que usará generatePlaylist
  const [preferences, setPreferences] = useState({
    artists: [],
    tracks: [],
    genres: [],
    decades: [],
    popularity: { key: 'any', min: 0, max: 100 },
    mood: null,
  });

  // Estado de la playlist y de la UI
  const [playlist, setPlaylist] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Favoritos e historial
  const [favoriteTrackIds, setFavoriteTrackIds] = useState([]);
  const [playlistHistory, setPlaylistHistory] = useState([]);

  // Guardado en Spotify
  const [savingPlaylist, setSavingPlaylist] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

/*
  Comprobación de autenticación:
  En App Router, la protección de ruta se hace en cliente (localStorage) y redirigimos a "/" si no hay sesión válida.
*/
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!isAuthenticated || !isAuthenticated()) {
      router.push('/');
    } else {
      setCheckingAuth(false);
    }
  }, [router]);


/*
  Cargar favoritos, preferencias e historial desde localStorage al arrancar
  Persistencia local: favoritos, preferencias de widgets e historial para mantener la UX entre recargas.
*/
  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      // Favoritos
      const storedFavs = localStorage.getItem('favorite_tracks');
      if (storedFavs) {
        const parsedFavs = JSON.parse(storedFavs);
        if (Array.isArray(parsedFavs)) {
          setFavoriteTrackIds(parsedFavs);
        }
      }

      // Preferencias de widgets
      const storedPrefs = localStorage.getItem('widget_preferences');
      if (storedPrefs) {
        const parsedPrefs = JSON.parse(storedPrefs);
        if (parsedPrefs && typeof parsedPrefs === 'object') {
          setPreferences((prev) => ({
            ...prev,
            ...parsedPrefs,
          }));
        }
      }

      // Historial de playlists
      const storedHistory = localStorage.getItem('playlist_history');
      if (storedHistory) {
        const parsedHistory = JSON.parse(storedHistory);
        if (Array.isArray(parsedHistory)) {
          setPlaylistHistory(parsedHistory);
        }
      }
    } catch (e) {
      console.error('Error leyendo datos de localStorage', e);
    }
  }, []);

  // Guardar preferencias de widgets en localStorage cada vez que cambian
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('widget_preferences', JSON.stringify(preferences));
    } catch (e) {
      console.error('Error guardando preferencias en localStorage', e);
    }
  }, [preferences]);

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('spotify_token');
      localStorage.removeItem('spotify_refresh_token');
      localStorage.removeItem('spotify_token_expiration');
    }
    router.push('/');
  };

  // Handlers de cada widget
  const handleArtistsChange = (artists) => {
    setPreferences((prev) => ({
      ...prev,
      artists,
    }));
  };

  const handleTracksChange = (tracks) => {
    setPreferences((prev) => ({
      ...prev,
      tracks,
    }));
  };

  const handleGenresChange = (genres) => {
    setPreferences((prev) => ({
      ...prev,
      genres,
    }));
  };

  const handleDecadesChange = (decades) => {
    setPreferences((prev) => ({
      ...prev,
      decades,
    }));
  };

  const handlePopularityChange = (popularity) => {
    setPreferences((prev) => ({
      ...prev,
      popularity,
    }));
  };

  const handleMoodChange = (moodSettings) => {
    setPreferences((prev) => ({
      ...prev,
      mood: moodSettings,
    }));
  };

  // Guardar favoritos en estado + localStorage
  const toggleFavorite = (track) => {
    if (!track?.id) return;

    setFavoriteTrackIds((prev) => {
      let next;
      if (prev.includes(track.id)) {
        next = prev.filter((id) => id !== track.id);
      } else {
        next = [...prev, track.id];
      }

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('favorite_tracks', JSON.stringify(next));
        } catch (e) {
          console.error('Error guardando favoritos en localStorage', e);
        }
      }

      return next;
    });
  };

  // Eliminar track de la playlist
  const removeTrack = (trackId) => {
    setPlaylist((prev) => prev.filter((t) => t.id !== trackId));
  };
  

  // Spotify necesita al menos un "seed" (artist/track/genre) para generar recomendaciones/búsquedas con sentido.
  const hasSeeds =
    preferences.genres.length > 0 ||
    preferences.artists.length > 0 ||
    preferences.tracks.length > 0;

  // Append al historial y guardarlo en localStorage
  const appendToHistory = (tracks, prefsSnapshot) => {
    if (!tracks || tracks.length === 0) return;

    const first = tracks[0];
    const entry = {
      id: Date.now(),
      createdAt: new Date().toISOString(),
      trackCount: tracks.length,
      preferencesSnapshot: prefsSnapshot,
      firstTrack: first
        ? {
            id: first.id,
            name: first.name,
            artists:
              first.artists?.map((a) => a.name).join(', ') || 'Varios artistas',
          }
        : null,
      tracks,
    };

    setPlaylistHistory((prev) => {
      const next = [entry, ...prev].slice(0, 10); // limitar a 10 entradas
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('playlist_history', JSON.stringify(next));
        } catch (e) {
          console.error('Error guardando historial en localStorage', e);
        }
      }
      return next;
    });
  };

  // Cargar una playlist del historial
  const loadFromHistory = (entryId) => {
    const entry = playlistHistory.find((h) => h.id === entryId);
    if (!entry) return;

    if (entry.tracks && entry.tracks.length > 0) {
      setPlaylist(entry.tracks);
    }
    if (entry.preferencesSnapshot) {
      setPreferences(entry.preferencesSnapshot);
    }
  };

/*
  Generar playlist (sobrescribe lista y guarda en historial)
  generatePlaylist centraliza la lógica de mezcla (artists/tracks/genres/decade/mood/popularity) y devuelve tracks listos para pintar.
*/
  const handleGeneratePlaylist = async () => {
    if (!hasSeeds) return;

    setLoading(true);
    setError('');
    setSaveMessage('');
    setPlaylist([]);

    try {
      const currentPrefs = preferences;
      const tracks = await generatePlaylist(currentPrefs);
      const safeTracks = tracks || [];
      setPlaylist(safeTracks);
      appendToHistory(safeTracks, currentPrefs);
    } catch (err) {
      console.error(err);
      setError(
        err.message ||
          'No se ha podido generar la playlist. Puede faltar token de Spotify o credenciales válidas.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Refrescar playlist
  const handleRefreshPlaylist = async () => {
    if (!hasSeeds) return;

    setLoading(true);
    setError('');
    setSaveMessage('');

    try {
      const currentPrefs = preferences;
      const tracks = await generatePlaylist(currentPrefs);
      const safeTracks = tracks || [];
      setPlaylist(safeTracks);
      appendToHistory(safeTracks, currentPrefs);
    } catch (err) {
      console.error(err);
      setError(
        err.message ||
          'No se ha podido refrescar la playlist. Revisa el token de Spotify.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Añadir más canciones
  const handleAddMoreTracks = async () => {
    if (!hasSeeds) return;

    setLoading(true);
    setError('');

    try {
      const newTracks = await generatePlaylist(preferences);
      const currentById = new Map(playlist.map((t) => [t.id, t]));

      (newTracks || []).forEach((t) => {
        if (t && t.id && !currentById.has(t.id)) {
          currentById.set(t.id, t);
        }
      });

      setPlaylist(Array.from(currentById.values()));
    } catch (err) {
      console.error(err);
      setError(
        err.message ||
          'No se han podido añadir más canciones. Revisa el token de Spotify.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Guardar playlist actual en la cuenta de Spotify
  const handleSavePlaylistToSpotify = async () => {
    if (!playlist.length) {
      setSaveMessage('No hay canciones en la playlist para guardar.');
      return;
    }

    setSavingPlaylist(true);
    setSaveMessage('');

    try {
      const now = new Date();
      const name = `Taste Mixer - ${now.toLocaleDateString('es-ES')} ${now.toLocaleTimeString(
        'es-ES',
        { hour: '2-digit', minute: '2-digit' }
      )}`;

      const description =
        'Playlist generada con Spotify Taste Mixer (proyecto de Programación Web).';

      await savePlaylistOnSpotify(playlist, {
        name,
        description,
        isPublic: false,
      });

      setSaveMessage('✅ Playlist guardada en tu cuenta de Spotify.');
    } catch (err) {
      console.error(err);
      setSaveMessage(
        err.message ||
          'No se ha podido guardar la playlist en Spotify. Revisa las credenciales o vuelve a iniciar sesión.'
      );
    } finally {
      setSavingPlaylist(false);
    }
  };

  if (checkingAuth) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-black text-white">
        <span className="text-sm text-neutral-400">Comprobando sesión...</span>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-black via-neutral-900 to-black text-white">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-4 border-b border-neutral-800">
        <h1 className="text-xl font-semibold">Spotify Taste Mixer</h1>
        <button
          onClick={handleLogout}
          className="text-sm px-4 py-2 rounded-full border border-neutral-600 hover:bg-neutral-800 transition"
        >
          Cerrar sesión
        </button>
      </header>

      {/* Contenido principal */}
      <section className="px-8 py-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold mb-1">Dashboard</h2>
            <p className="text-sm text-neutral-400">
              Configura tus preferencias con los widgets y genera una playlist
              personalizada.
            </p>
          </div>

          <button
            onClick={handleGeneratePlaylist}
            disabled={loading || !hasSeeds}
            className="inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold
                       bg-emerald-500 text-black disabled:opacity-50 disabled:cursor-not-allowed
                       hover:bg-emerald-400 transition"
          >
            {loading ? 'Generando…' : 'Generar playlist'}
          </button>
        </div>

        {error && (
          <p className="text-sm text-red-400 mb-4">
            {error}
          </p>
        )}

        <div className="grid gap-4 lg:grid-cols-3">
          {/* Zona de widgets */}
          <div className="lg:col-span-2 grid gap-4 md:grid-cols-2">
            <ArtistWidget
              selectedItems={preferences.artists}
              onSelect={handleArtistsChange}
            />

            <TrackWidget
              selectedItems={preferences.tracks}
              onSelect={handleTracksChange}
            />

            <GenreWidget
              selectedItems={preferences.genres}
              onSelect={handleGenresChange}
            />

            <DecadeWidget
              selectedItems={preferences.decades}
              onSelect={handleDecadesChange}
            />

            <MoodWidget
              selectedItems={preferences.mood}
              onSelect={handleMoodChange}
            />

            <PopularityWidget
              selectedItems={preferences.popularity}
              onSelect={handlePopularityChange}
            />
          </div>

          {/* Zona de playlist + historial */}
          <div className="flex flex-col gap-4">
            <PlaylistDisplay
              tracks={playlist}
              favoriteIds={favoriteTrackIds}
              onToggleFavorite={toggleFavorite}
              onRemove={removeTrack}
              onRefresh={handleRefreshPlaylist}
              onAddMore={handleAddMoreTracks}
              onSaveToSpotify={handleSavePlaylistToSpotify}
              isLoading={loading}
              hasSeeds={hasSeeds}
              savingToSpotify={savingPlaylist}
              saveMessage={saveMessage}
            />

            <section className="border border-neutral-800 rounded-2xl p-3 bg-neutral-900/80">
              <header className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-neutral-200">
                  Historial de playlists
                </h4>
                {playlistHistory.length > 0 && (
                  <span className="text-[10px] text-neutral-500">
                    {playlistHistory.length} guardadas
                  </span>
                )}
              </header>

              {playlistHistory.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  Aún no has guardado ninguna playlist generada.
                </p>
              ) : (
                <ul className="space-y-1 max-h-40 overflow-y-auto text-xs">
                  {playlistHistory.map((entry) => {
                    let createdLabel = '';
                    try {
                      createdLabel = new Date(entry.createdAt).toLocaleString(
                        'es-ES',
                        {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        }
                      );
                    } catch {
                      createdLabel = entry.createdAt;
                    }

                    return (
                      <li
                        key={entry.id}
                        className="border border-neutral-800 rounded-lg px-2 py-1 flex flex-col gap-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-neutral-200">
                            {entry.firstTrack?.name || 'Playlist sin título'}
                          </span>
                          <span className="text-[10px] text-neutral-500">
                            {createdLabel}
                          </span>
                        </div>
                        {entry.firstTrack?.artists && (
                          <span className="text-[10px] text-neutral-400 truncate">
                            {entry.firstTrack.artists}
                          </span>
                        )}
                        <span className="text-[10px] text-neutral-500">
                          {entry.trackCount} canciones ·{' '}
                          {entry.preferencesSnapshot?.genres?.length
                            ? `Géneros: ${entry.preferencesSnapshot.genres.join(
                                ', '
                              )}`
                            : 'Sin géneros específicos'}
                        </span>
                        <button
                          type="button"
                          onClick={() => loadFromHistory(entry.id)}
                          className="mt-1 self-start text-[10px] px-2 py-0.5 rounded-full border border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/10"
                        >
                          Cargar playlist
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}
