'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSpotifyAuthUrl, isAuthenticated } from '@/lib/auth';

export default function HomePage() {
  const router = useRouter();

  // Si ya hay token válido en localStorage vamos a /dashboard
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (typeof isAuthenticated === 'function' && isAuthenticated()) {
      router.push('/dashboard');
    }
  }, [router]);

  const handleLogin = () => {
    const authUrl = getSpotifyAuthUrl();
    // Si faltan variables de entorno, Spotify devolverá error en la pantalla de login.
    window.location.href = authUrl;
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-b from-black via-neutral-900 to-black text-white">
      <div className="max-w-md w-full px-6 py-8 bg-neutral-900/80 rounded-3xl shadow-xl border border-neutral-800">
        <h1 className="text-3xl font-bold mb-2 text-center">
          Spotify Taste Mixer
        </h1>

        <p className="text-neutral-400 text-center mb-8">
          Inicia sesión con tu cuenta de Spotify y genera playlists
          personalizadas en función de tus gustos musicales.
        </p>

        <button
          onClick={handleLogin}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 font-semibold bg-emerald-500 hover:bg-emerald-400 text-black transition"
        >
          <span>Iniciar sesión con Spotify</span>
        </button>

        <p className="mt-4 text-xs text-neutral-500 text-center">
          Serás redirigido a Spotify para autorizar la aplicación. No
          compartimos tu contraseña, solo usamos el acceso vía OAuth.
        </p>
      </div>
    </main>
  );
}
