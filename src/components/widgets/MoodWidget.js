// src/components/widgets/MoodWidget.js
'use client';

import { useEffect, useState } from 'react';

// Presets de mood: valores 0–100 que luego se usan para ordenar/filtrar tracks (energy/valence/danceability/acousticness).
const MOOD_PRESETS = [
  {
    key: 'happy',
    label: 'Happy 😊',
    energy: 70,
    valence: 80,
    danceability: 70,
    acousticness: 20,
  },
  {
    key: 'sad',
    label: 'Sad 😢',
    energy: 30,
    valence: 20,
    danceability: 30,
    acousticness: 60,
  },
  {
    key: 'energetic',
    label: 'Energetic ⚡',
    energy: 85,
    valence: 60,
    danceability: 80,
    acousticness: 10,
  },
  {
    key: 'calm',
    label: 'Calm 🌙',
    energy: 25,
    valence: 55,
    danceability: 40,
    acousticness: 80,
  },
];

const DEFAULT_STATE = {
  mood: null,
  energy: 50,
  valence: 50,
  danceability: 50,
  acousticness: 50,
};

export default function MoodWidget({ selectedItems = null, onSelect }) {
  const [state, setState] = useState(selectedItems || DEFAULT_STATE);

  // Sincroniza el estado interno si el padre carga preferencias guardadas (localStorage) y las pasa como selectedItems.
  useEffect(() => {
    if (selectedItems) {
      setState(selectedItems);
    }
  }, [selectedItems]);

  // Actualiza estado local y notifica al padre (Dashboard) para guardar preferencias y regenerar playlist.
  const emit = (next) => {
    setState(next);
    if (onSelect) onSelect(next);
  };

  const applyPreset = (preset) => {
    const next = {
      mood: preset.key,
      energy: preset.energy,
      valence: preset.valence,
      danceability: preset.danceability,
      acousticness: preset.acousticness,
    };
    emit(next);
  };

  // Si el usuario ajusta sliders manualmente, se desactiva el preset seleccionado.
  const handleSliderChange = (key, value) => {
    const next = {
      ...state,
      [key]: Number(value),
      mood: null,
    };
    emit(next);
  };

  return (
    <section className="rounded-2xl bg-neutral-900/80 border border-neutral-800 p-4 flex flex-col gap-3">
      <header>
        <h3 className="text-sm font-semibold mb-1">😊 Mood</h3>
        <p className="text-xs text-neutral-400">
          Ajusta el nivel de energía y el carácter de las canciones.
        </p>
      </header>

      {/* Presets */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {MOOD_PRESETS.map((preset) => {
          const active = state.mood === preset.key;
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`px-2 py-1 rounded-lg border transition ${
                active
                  ? 'bg-emerald-500 text-black border-emerald-400'
                  : 'bg-neutral-900 text-neutral-200 border-neutral-700 hover:border-emerald-500'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Sliders */}
      <div className="flex flex-col gap-3 mt-1">
        <SliderRow
          label="Energy"
          value={state.energy}
          onChange={(v) => handleSliderChange('energy', v)}
        />
        <SliderRow
          label="Valence (felicidad)"
          value={state.valence}
          onChange={(v) => handleSliderChange('valence', v)}
        />
        <SliderRow
          label="Danceability"
          value={state.danceability}
          onChange={(v) => handleSliderChange('danceability', v)}
        />
        <SliderRow
          label="Acousticness"
          value={state.acousticness}
          onChange={(v) => handleSliderChange('acousticness', v)}
        />
      </div>
    </section>
  );
}

function SliderRow({ label, value, onChange }) {
  return (
    <div className="flex flex-col gap-1 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-neutral-200">{label}</span>
        <span className="text-neutral-400">{value}</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full accent-emerald-500"
      />
    </div>
  );
}
