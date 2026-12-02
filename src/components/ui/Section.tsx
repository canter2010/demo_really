'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function Section({ id, title, description, children }: {
  id: string; title: string; description?: string; children: ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      section.getBoundingClientRect().top < window.innerHeight) return;

    function reveal() {
      if (section) section.dataset.scrollReveal = 'visible';
      observer.disconnect();
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) reveal();
    }, { rootMargin: '0px 0px -24px' });

    section.dataset.scrollReveal = 'pending';
    observer.observe(section);
    section.addEventListener('focusin', reveal);
    return () => {
      observer.disconnect();
      section.removeEventListener('focusin', reveal);
      delete section.dataset.scrollReveal;
    };
  }, []);

  return (
    <section ref={sectionRef} id={id} aria-labelledby={`${id}-title`} className="studio-section">
      <header className="section-heading">
        <h2 id={`${id}-title`}>{title}</h2>
        {description && <p>{description}</p>}
      </header>
      {children}
    </section>
  );
}
