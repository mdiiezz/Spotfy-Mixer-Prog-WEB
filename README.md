# Spotify Taste Mixer (Next.js + React + Tailwind)

Proyecto de **Programación Web**: aplicación web que autentica al usuario con **Spotify OAuth 2.0 (Authorization Code)** y permite generar una playlist basada en preferencias (artistas, tracks, géneros, décadas, popularidad y mood).

## ✅ Funcionalidades implementadas

- Login con Spotify (OAuth + `state` anti-CSRF).
- Intercambio de `code` → `access_token` + `refresh_token` mediante endpoint propio (no se expone el `client_secret` en cliente).
- Refresh automático del `access_token` cuando caduca (si existe `refresh_token`).
- Dashboard con widgets:
  - **Artists**: búsqueda y selección (máx. 5).
  - **Tracks**: búsqueda y selección de canciones.
  - **Genres**: selección múltiple (con fallback local si el endpoint de seeds falla).
  - **Decades**: filtro por décadas.
  - **Popularity**: presets de popularidad.
  - **Mood**: presets + sliders (energy/valence/danceability/acousticness).
- Generación de playlist (máx. 30 tracks) con:
  - Tracks elegidos + top-tracks por artista + búsqueda por género.
  - Filtros por década y popularidad.
  - Ordenación por “cercanía” al mood usando `audio-features`.
- Gestión UI de la playlist:
  - Favoritos (⭐) y eliminación de tracks.
  - Refrescar / Añadir más.
  - Guardar playlist en la cuenta del usuario.

## Endpoints / Spotify Web API utilizados

- `GET /v1/search` (artists + tracks)
- `GET /v1/recommendations/available-genre-seeds` (lista de géneros; con fallback local si falla)
- `GET /v1/artists/{id}/top-tracks`
- `GET /v1/audio-features?ids=...`
- `GET /v1/me`
- `POST /v1/users/{user_id}/playlists`
- `POST /v1/playlists/{playlist_id}/tracks`

## Configuración en Spotify Developer (para poder probar OAuth)

> Esta configuración es necesaria para que el login funcione: **Spotify solo redirige a URIs registradas**.

1. Crear una App en Spotify Developer.
2. En la configuración de la App, añadir **Redirect URI** (debe coincidir EXACTO):
   - `http://127.0.0.1:3000/auth/callback`
3. Copiar `Client ID` y `Client Secret` y ponerlos en `.env.local`.

### Scopes solicitados

La app solicita estos scopes para poder leer perfil y guardar playlists:

- `user-read-private`
- `user-read-email`
- `user-top-read`
- `playlist-modify-public`
- `playlist-modify-private`

## Variables de entorno

Ver `.env.example` (en la entrega no se incluye `.env.local` con credenciales reales).

- `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET`  
  Usados por los **Route Handlers** para intercambiar `code` por tokens y refrescar tokens.
- `NEXT_PUBLIC_SPOTIFY_CLIENT_ID`  
  Usado en cliente para construir la URL de autorización.
- `NEXT_PUBLIC_REDIRECT_URI`  
  Debe coincidir con el Redirect URI registrado en Spotify Developer (por defecto: `http://127.0.0.1:3000/auth/callback`).

> Nota: si faltan variables o el Redirect URI no coincide, Spotify devolverá error en su pantalla de autorización.

## Cómo ejecutar

1. Instalar dependencias:
   - `npm install`
2. Crear `.env.local` a partir de `.env.example` y rellenar valores (Client ID/Secret + Redirect URI).
3. Ejecutar:
   - `npm run dev`
4. Abrir:
   - `http://127.0.0.1:3000`

## Notas técnicas

- Tokens se guardan en `localStorage`:
  - `spotify_token`
  - `spotify_refresh_token`
  - `spotify_token_expiration`
- Endpoints internos (Next Route Handlers):
  - `POST /api/spotify-token` → intercambio de `code` por tokens.
  - `POST /api/refresh-token` → refresh de `access_token`.
