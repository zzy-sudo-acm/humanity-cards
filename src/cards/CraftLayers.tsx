import type { PropsWithChildren } from 'react';

export function FrontEtching({ children }: PropsWithChildren) {
  return (
    <svg viewBox="0 0 344 506" className="absolute inset-0 w-full h-full pointer-events-none z-10" fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}

export function LatentFoil({ children }: PropsWithChildren) {
  return <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">{children}</svg>;
}

export function BackCrest({ children }: PropsWithChildren) {
  return (
    <svg viewBox="0 0 344 506" className="absolute inset-0 w-full h-full pointer-events-none z-0 ur-back-latent-crest" fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}
