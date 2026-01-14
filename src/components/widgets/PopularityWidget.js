// src/components/widgets/PopularityWidget.js
'use client';

// Presets de popularidad (0–100): se usan para filtrar tracks según el atributo "popularity" de Spotify.
const PRESETS = [
  { key: 'any', label: 'Cualquiera (0-100)', min: 0, max: 100 },
  { key: 'underground', label: 'Underground (0-50)', min: 0, max: 50 },
  { key: 'popular', label: 'Popular (50-80)', min: 50, max: 80 },
  { key: 'mainstream', label: 'Mainstream (80-100)', min: 80, max: 100 },
];

export default function PopularityWidget({ selectedItems = null, onSelect }) {
  const currentKey = selectedItems?.key || 'any';

  // Notifica al padre el rango seleccionado (min/max) para que generatePlaylist lo aplique al mezclar resultados.
  const handleSelect = (preset) => {
    if (!onSelect) return;
    onSelect({
      key: preset.key,
      min: preset.min,
      max: preset.max,
    });
  };

  return (
    <section className="rounded-2xl bg-neutral-900/80 border border-neutral-800 p-4 flex flex-col gap-3">
      <header>
        <h3 className="text-sm font-semibold mb-1">📊 Popularity</h3>
        <p className="text-xs text-neutral-400">
          Decide si quieres hits mainstream o joyas más underground.
        </p>
      </header>

      <div className="flex flex-col gap-2 text-xs">
        {PRESETS.map((preset) => {
          const isActive = currentKey === preset.key;
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => handleSelect(preset)}
              className={`w-full text-left px-3 py-2 rounded-xl border transition ${
                isActive
                  ? 'bg-emerald-500 text-black border-emerald-400'
                  : 'bg-neutral-900 text-neutral-200 border-neutral-700 hover:border-emerald-500'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
