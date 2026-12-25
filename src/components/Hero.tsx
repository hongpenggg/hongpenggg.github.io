import type { ReactNode, RefObject } from 'react';

export function Hero({
  slot,
  children,
}: {
  slot: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  return (
    <div className="hero" id="top">
      {children}
      <section className="hero-body" aria-label="Introduction">
        <div className="hero-slot" data-testid="hero-slot" ref={slot}>
          <h1 className="hero-name wrap">
            <span>Hongpeng</span> <span>Wei</span>
          </h1>
        </div>
        <div className="hero-copy wrap">
          <p className="hero-statement">I build software people can pick up and use.</p>
          <p className="hero-intro">
            I&rsquo;m a student developer in Singapore. I use psychology, data and AI to make tools
            that are accessible, carefully made and fun, and I run Bit by Bit Coding, which teaches
            young people to code for free.
          </p>
        </div>
      </section>
    </div>
  );
}
