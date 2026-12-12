'use client';
import { useEffect, useState } from 'react';

/**
 * Confirmation en deux appuis, à la place de confirm() (bloqué dans certains navigateurs
 * intégrés, où il répond toujours « non »). Le 1er appui « arme » le bouton, le 2e lance l'action ;
 * sans 2e appui, il se désarme seul. Un seul bouton armé à la fois par écran.
 *
 *   const two = useTwoStep();
 *   <button onClick={() => two.tap('suppr', () => supprimer())}>
 *     {two.armed('suppr') ? 'Supprimer ?' : 'Supprimer'}
 *   </button>
 */
export function useTwoStep(timeoutMs = 4000) {
  const [key, setKey] = useState<string | null>(null);

  useEffect(() => {
    if (key === null) return;
    const t = setTimeout(() => setKey(null), timeoutMs);
    return () => clearTimeout(t);
  }, [key, timeoutMs]);

  return {
    armed: (k: string) => key === k,
    tap(k: string, action: () => void) {
      if (key === k) { setKey(null); action(); }
      else setKey(k);
    },
    reset: () => setKey(null),
  };
}
