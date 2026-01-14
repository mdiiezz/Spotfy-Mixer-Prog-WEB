// src/lib/spotify.js

import { getAccessToken, refreshAccessToken } from './auth';

// Base URL de Spotify Web API (v1)
const SPOTIFY_BASE_URL = 'https://api.spotify.com/v1';

/**
 * Construye la URL completa a partir de un endpoint relativo
 * o deja pasar si ya es una URL absoluta.
 */
function buildUrl(endpoint) {
  if (endpoint.startsWith('http')) return endpoint;
  return `${SPOTIFY_BASE_URL}${endpoint}`;
}

/**
 * Helper general para llamar a la API de Spotify con:
 * - token actual
 * - refresh automático si devuelve 401
 * - manejo básico de errores
 */
export async function spotifyRequest(endpoint, options = {}, retry = true) {
  let token = getAccessToken();

  if (!token) {
    const newToken = await refreshAccessToken();
    if (!newToken) {
      // Si no hay forma de recuperar token pasamos a login
      if (typeof window !== 'undefined') {
        window.location.href = '/';
      }
      throw new Error('No Spotify token available');
    }
    token = newToken;
  }

  const url = buildUrl(endpoint);

  const response = await fetch(url, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  // Token caducado, intentamos refrescar y reintentamos una vez
  if (response.status === 401 && retry) {
    const newToken = await refreshAccessToken();
    if (!newToken) {
      if (typeof window !== 'undefined') {
        window.location.href = '/';
      }
      throw new Error('Unable to refresh Spotify token');
    }

    const retryResponse = await fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${newToken}`,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    if (!retryResponse.ok) {
      throw new Error(
        `Spotify error ${retryResponse.status}: ${retryResponse.statusText}`
      );
    }

    return retryResponse.json();
  }

  if (!response.ok) {
    throw new Error(
      `Spotify error ${response.status}: ${response.statusText}`
    );
  }

  return response.json();
}

// FUNCIONES AUXILIARES PARA LA APP

/**
 * Buscar artistas por nombre.
 * Endpoint: GET /search?type=artist&q={query}
 */
export async function searchArtists(query, limit = 10) {
  if (!query) return [];
  const data = await spotifyRequest(
    `/search?type=artist&q=${encodeURIComponent(query)}&limit=${limit}`
  );
  return data?.artists?.items || [];
}

/**
 * Buscar canciones por nombre.
 * Endpoint: GET /search?type=track&q={query}
 */
export async function searchTracks(query, limit = 10) {
  if (!query) return [];
  const data = await spotifyRequest(
    `/search?type=track&q=${encodeURIComponent(query)}&limit=${limit}`
  );
  return data?.tracks?.items || [];
}

/**
 * Top tracks de un artista.
 * Endpoint: GET /artists/{id}/top-tracks
 */
export async function getArtistTopTracks(artistId, market = 'US') {
  if (!artistId) return [];
  const data = await spotifyRequest(
    `/artists/${artistId}/top-tracks?market=${market}`
  );
  return data?.tracks || [];
}

/**
 * Perfil del usuario (por si luego quiere crear playlist en su cuenta).
 * Endpoint: GET /me
 */
export async function getUserProfile() {
  return spotifyRequest('/me');
}

/**
 * Obtiene audio features para una lista de tracks.
 * Endpoint: GET /audio-features?ids=...
 */
export async function getAudioFeatures(trackIds = []) {
  const ids = (trackIds || []).filter(Boolean).slice(0, 100);
  if (ids.length === 0) return [];

  const data = await spotifyRequest(`/audio-features?ids=${ids.join(',')}`);
  return data?.audio_features || [];
}

// GENERACIÓN DE PLAYLIST

/**
 * Genera una playlist combinando:
 * - Tracks seleccionados por el usuario (Track Widget)
 * - Top tracks de artistas seleccionados (Artist Widget)
 * - Búsquedas por género (Genre Widget)
 * - Filtro por décadas
 * - Filtro por popularidad
 *
 * La estructura esperada de `preferences`:
 * {
 *   artists: [{ id, name, ... }],
 *   tracks:  [trackObj, ...],
 *   genres:  ['rock', 'jazz', ...],
 *   decades: ['1990s', '2000s', ...] o ['1990', '2000', ...],
 *   popularity: [min, max]  o  { min: 0, max: 100 }
 * }
 */
export async function generatePlaylist(preferences) {
  const {
    artists = [],
    tracks = [],
    genres = [],
    decades = [],
    popularity = null,
    mood = null,
  } = preferences || {};

  let allTracks = [];

  // 0. Empezar por las canciones que el usuario ha elegido explícitamente
  //    en el Track Widget (se mantienen al principio).
  if (Array.isArray(tracks) && tracks.length > 0) {
    allTracks.push(...tracks);
  }

  // 1. Top tracks de cada artista seleccionado
  if (Array.isArray(artists) && artists.length > 0) {
    const topTracksArrays = await Promise.all(
      artists.map((artist) => getArtistTopTracks(artist.id))
    );

    topTracksArrays.forEach((artistTracks) => {
      if (Array.isArray(artistTracks)) {
        allTracks.push(...artistTracks);
      }
    });
  }

  // 2. Búsquedas por géneros (genre:rock, genre:jazz, etc.)
  if (Array.isArray(genres) && genres.length > 0) {
    for (const genre of genres) {
      const data = await spotifyRequest(
        `/search?type=track&q=genre:${encodeURIComponent(genre)}&limit=20`
      );
      const genreTracks = data?.tracks?.items || [];
      allTracks.push(...genreTracks);
    }
  }

  // 3. Filtrar por década (1950s, 1960s, etc. o '1990', '2000'…)
  if (Array.isArray(decades) && decades.length > 0) {
    allTracks = allTracks.filter((track) => {
      if (!track?.album?.release_date) return false;
      const year = new Date(track.album.release_date).getFullYear();
      return decades.some((decade) => {
        const decadeStart = parseInt(decade, 10); // "1990s" -> 1990
        if (Number.isNaN(decadeStart)) return false;
        return year >= decadeStart && year < decadeStart + 10;
      });
    });
  }

  // 4. Filtrar por popularidad.
  //    Aceptamos tanto [min, max] como {min, max}.
  if (popularity) {
    let min = 0;
    let max = 100;

    if (Array.isArray(popularity)) {
      [min, max] = popularity;
    } else if (typeof popularity === 'object') {
      min = popularity.min ?? 0;
      max = popularity.max ?? 100;
    }

    allTracks = allTracks.filter((track) => {
      const p = track?.popularity ?? 0;
      return p >= min && p <= max;
    });
  }

  // 5. Eliminar duplicados manteniendo el orden
  const seen = new Set();
  const uniqueTracks = [];

  for (const track of allTracks) {
    if (!track || !track.id) continue;
    if (seen.has(track.id)) continue;
    seen.add(track.id);
    uniqueTracks.push(track);
  }

  // 5.1) Mood: ordenar por cercanía a los targets (energy/valence/danceability/acousticness)
  // Nota: la API de Spotify devuelve estos valores en rango 0..1, nosotros trabajamos en 0..100.
  if (mood && typeof mood === 'object') {
    try {
      const target = {
        energy: typeof mood.energy === 'number' ? mood.energy / 100 : null,
        valence: typeof mood.valence === 'number' ? mood.valence / 100 : null,
        danceability:
          typeof mood.danceability === 'number' ? mood.danceability / 100 : null,
        acousticness:
          typeof mood.acousticness === 'number' ? mood.acousticness / 100 : null,
      };

      const idsForFeatures = uniqueTracks.slice(0, 100).map((t) => t.id);
      const features = await getAudioFeatures(idsForFeatures);
      const map = new Map(
        (features || []).filter(Boolean).map((f) => [f.id, f])
      );

      const score = (f) => {
        if (!f) return Number.POSITIVE_INFINITY;
        let s = 0;
        let n = 0;

        for (const key of ['energy', 'valence', 'danceability', 'acousticness']) {
          const t = target[key];
          if (typeof t === 'number' && typeof f[key] === 'number') {
            s += Math.abs(f[key] - t);
            n += 1;
          }
        }

        // Si no había targets válidos, no penalizamos
        if (n === 0) return 0;
        return s / n;
      };

      uniqueTracks.sort((a, b) => {
        const sa = score(map.get(a.id));
        const sb = score(map.get(b.id));
        return sa - sb;
      });
    } catch (err) {
      console.error('Error aplicando filtros de mood:', err);
      // Si falla, dejamos el orden original
    }
  }

  // 6. Limitar a 30 canciones
  return uniqueTracks.slice(0, 30);
}

// GUARDAR PLAYLIST EN SPOTIFY (EXTRA OPCIONAL)

/**
 * Crea una playlist nueva en la cuenta del usuario y añade las canciones actuales.
 *
 * - tracks: array de objetos track (los mismos que devuelve la API de Spotify)
 * - options:
 *    - name: nombre de la playlist (opcional)
 *    - description: descripción (opcional)
 *    - isPublic: si la playlist es pública o no (por defecto, false)
 */
export async function savePlaylistOnSpotify(
  tracks,
  { name, description, isPublic = false } = {}
) {
  if (!Array.isArray(tracks) || tracks.length === 0) {
    throw new Error('No hay canciones en la playlist para guardar.');
  }

  // 1) Obtener el usuario actual
  let me;
  try {
    me = await getUserProfile();
  } catch (err) {
    console.error('Error obteniendo usuario de Spotify', err);
    throw new Error(
      'No se ha podido obtener tu usuario de Spotify. Revisa el inicio de sesión.'
    );
  }

  const userId = me?.id;
  if (!userId) {
    throw new Error('No se ha podido obtener tu usuario de Spotify.');
  }

  // 2) Crear la playlist vacía
  const now = new Date();
  const defaultName =
    name ||
    `Taste Mixer - ${now.toLocaleDateString(
      'es-ES'
    )} ${now.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;

  const defaultDescription =
    description ||
    'Playlist generada automáticamente con Spotify Taste Mixer (proyecto de Programación Web).';

  const playlistData = await spotifyRequest(
    `/users/${encodeURIComponent(userId)}/playlists`,
    {
      method: 'POST',
      body: JSON.stringify({
        name: defaultName,
        description: defaultDescription,
        public: isPublic,
      }),
    }
  );

  const playlistId = playlistData?.id;
  if (!playlistId) {
    throw new Error('La playlist se ha creado de forma incorrecta en Spotify.');
  }

  // 3) Añadir los tracks a la playlist
  const uris = tracks
    .filter((t) => t && t.id)
    .map((t) => `spotify:track:${t.id}`);

  if (uris.length === 0) {
    throw new Error(
      'Las canciones de la playlist no tienen IDs válidos de Spotify.'
    );
  }

  // Nuestro límite de playlist es 30 temas, así que cabe en una sola llamada
  await spotifyRequest(
    `/playlists/${encodeURIComponent(playlistId)}/tracks`,
    {
      method: 'POST',
      body: JSON.stringify({ uris }),
    }
  );

  // Devolvemos los datos de la playlist por si quieres usar el enlace, nombre, etc.
  return playlistData;
}
