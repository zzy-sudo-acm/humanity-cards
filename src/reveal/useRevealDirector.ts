import { useEffect, useState } from 'react';
import type { RevealDirector } from './revealRegistry';
import type { RevealDirectorComponent } from './types';

export function useRevealDirector(director: RevealDirector | null | undefined) {
  const [loaded, setLoaded] = useState<{
    director: RevealDirector;
    Component: RevealDirectorComponent | null;
  }>();

  useEffect(() => {
    if (!director) return;
    let active = true;
    const settle = (Component: RevealDirectorComponent | null) => {
      if (active) setLoaded({ director, Component });
    };
    void director.load().then(settle, () => settle(null));
    return () => { active = false; };
  }, [director]);

  if (!director) return null;
  return loaded?.director === director ? loaded.Component : undefined;
}
