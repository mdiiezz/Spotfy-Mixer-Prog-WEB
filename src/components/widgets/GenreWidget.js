// src/components/widgets/GenreWidget.js
"use client";

import { useEffect, useMemo, useState } from "react";
import { spotifyRequest } from "@/lib/spotify";

/**
 * Fallback local: si Spotify no devuelve la lista de seeds (endpoint deprecated/limitado,
 * token inválido, etc.), usamos una lista estática para que la app siga funcionando.
 */
const FALLBACK_GENRES = [
  "acoustic",
  "afrobeat",
  "alt-rock",
  "alternative",
  "ambient",
  "anime",
  "black-metal",
  "bluegrass",
  "blues",
  "bossanova",
  "brazil",
  "breakbeat",
  "british",
  "cantopop",
  "chicago-house",
  "children",
  "chill",
  "classical",
  "club",
  "comedy",
  "country",
  "dance",
  "dancehall",
  "death-metal",
  "deep-house",
  "detroit-techno",
  "disco",
  "disney",
  "drum-and-bass",
  "dub",
  "dubstep",
  "electronic",
  "emo",
  "folk",
  "forro",
  "funk",
  "garage",
  "gospel",
  "goth",
  "groove",
  "grunge",
  "hard-rock",
  "hardcore",
  "hardstyle",
  "heavy-metal",
  "hip-hop",
  "holidays",
  "honky-tonk",
  "house",
  "idm",
  "indian",
  "indie",
  "indie-pop",
  "industrial",
  "j-dance",
  "j-idol",
  "j-pop",
  "j-rock",
  "jazz",
  "k-pop",
  "kids",
  "latin",
  "latino",
  "malay",
  "mandopop",
  "metal",
  "metal-misc",
  "metalcore",
  "minimal-techno",
  "movies",
  "mpb",
  "new-age",
  "new-release",
  "opera",
  "pagode",
  "party",
  "philippines-opm",
  "piano",
  "pop",
  "pop-film",
  "post-dubstep",
  "power-pop",
  "progressive-house",
  "psych-rock",
  "punk",
  "punk-rock",
  "r-n-b",
  "rainy-day",
  "reggae",
  "reggaeton",
  "road-trip",
  "rock",
  "rock-n-roll",
  "rockabilly",
  "romance",
  "sad",
  "salsa",
  "samba",
  "sertanejo",
  "show-tunes",
  "singer-songwriter",
  "ska",
  "sleep",
  "songwriter",
  "soul",
  "soundtracks",
  "spanish",
  "study",
  "summer",
  "swedish",
  "synth-pop",
  "tango",
  "techno",
  "trance",
  "trip-hop",
  "turkish",
  "work-out",
  "world-music",
];

export default function GenreWidget({ selectedItems = [], onSelect }) {
  const [search, setSearch] = useState("");
  const [genres, setGenres] = useState(FALLBACK_GENRES);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
       // Enunciado: GET /recommendations/available-genre-seeds
        const data = await spotifyRequest("/recommendations/available-genre-seeds");
        if (isMounted && Array.isArray(data?.genres) && data.genres.length > 0) {
          setGenres(data.genres);
        }
      } catch {
        // fallback silencioso: nos quedamos con FALLBACK_GENRES
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredGenres = useMemo(() => {
    const term = search.toLowerCase();
    return genres.filter((g) => g.toLowerCase().includes(term));
  }, [search, genres]);

  const toggleGenre = (genre) => {
    if (!onSelect) return;

    if (selectedItems.includes(genre)) {
      onSelect(selectedItems.filter((g) => g !== genre));
    } else {
      onSelect([...selectedItems, genre]);
    }
  };

  return (
    <section className="bg-neutral-900/80 rounded-2xl p-4 flex flex-col gap-3 shadow-lg">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-white">Géneros</h2>
        <span className="text-xs text-neutral-400">
          {selectedItems.length} seleccionados
        </span>
      </header>

      <input
        type="text"
        placeholder="Buscar género..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-md bg-neutral-900 border border-neutral-700 text-sm px-3 py-2 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
        {filteredGenres.length === 0 && (
          <p className="col-span-full text-xs text-neutral-500">
            No se han encontrado géneros.
          </p>
        )}

        {filteredGenres.map((genre) => {
          const isActive = selectedItems.includes(genre);
          return (
            <button
              key={genre}
              type="button"
              onClick={() => toggleGenre(genre)}
              className={[
                "px-2 py-1 rounded-full text-xs border transition",
                isActive
                  ? "bg-emerald-500 border-emerald-400 text-black"
                  : "bg-neutral-900 border-neutral-700 text-neutral-200 hover:bg-zinc-700",
              ].join(" ")}
            >
              {genre}
            </button>
          );
        })}
      </div>
    </section>
  );
}
