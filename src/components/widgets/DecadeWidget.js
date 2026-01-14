// src/components/widgets/DecadeWidget.js
'use client';

// Opciones predefinidas de década (se usan luego para filtrar por rango de año en generatePlaylist).
const DECADES = [
  '1960s',
  '1970s',
  '1980s',
  '1990s',
  '2000s',
  '2010s',
  '2020s',
];

export default function DecadeWidget({ selectedItems = [], onSelect }) {
  // Toggle multi-selección: permite seleccionar varias décadas y notifica al padre vía onSelect.
  const toggleDecade = (decade) => {
    if (!onSelect) return;
    const isSelected = selectedItems.includes(decade);
    if (isSelected) {
      onSelect(selectedItems.filter((d) => d !== decade));
    } else {
      onSelect([...selectedItems, decade]);
    }
  };

  return (
    <section className="rounded-2xl bg-neutral-900/80 border border-neutral-800 p-4 flex flex-col gap-3">
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">📅 Decades</h3>
        <span className="text-[11px] text-neutral-400">
          {selectedItems.length} seleccionadas
        </span>
      </header>

      <p className="text-xs text-neutral-400">
        Elige una o varias décadas para acotar el año de las canciones.
      </p>

      <div className="grid grid-cols-2 gap-2 text-xs">
        {DECADES.map((decade) => {
          const isActive = selectedItems.includes(decade);
          return (
            <button
              key={decade}
              type="button"
              onClick={() => toggleDecade(decade)}
              className={`px-2 py-1 rounded-full border transition ${
                isActive
                  ? 'bg-emerald-500 text-black border-emerald-400'
                  : 'bg-neutral-900 text-neutral-200 border-neutral-700 hover:border-emerald-500'
              }`}
            >
              {decade}
            </button>
          );
        })}
      </div>
    </section>
  );
}
