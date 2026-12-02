'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function Section({ id, title, description, children }: {
  id: string; title: string; description?: string; children: ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const seen = new WeakSet<HTMLElement>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target as HTMLElement;
        element.dataset.scrollReveal = 'visible';
        observer.unobserve(element);
      }
    }, { rootMargin: '0px 0px -24px' });

    function observeContent() {
      section?.querySelectorAll<HTMLElement>(':scope > :not(dialog, .catalog-grid), :scope > .catalog-grid > article').forEach((element) => {
        if (seen.has(element)) return;
        seen.add(element);
        if (element.getBoundingClientRect().top >= window.innerHeight) {
          element.dataset.scrollReveal = 'pending';
          observer.observe(element);
        }
      });
    }

    function revealFocused(event: FocusEvent) {
      const element = (event.target as Element).closest<HTMLElement>('[data-scroll-reveal="pending"]');
      if (!element) return;
      element.dataset.scrollReveal = 'visible';
      observer.unobserve(element);
    }

    observeContent();
    const changes = new MutationObserver(observeContent);
    const catalog = section.querySelector('.catalog-grid');
    if (catalog) changes.observe(catalog, { childList: true });
    section.addEventListener('focusin', revealFocused);
    return () => {
      observer.disconnect();
      changes.disconnect();
      section.removeEventListener('focusin', revealFocused);
      section.querySelectorAll<HTMLElement>('[data-scroll-reveal]').forEach((element) => {
        delete element.dataset.scrollReveal;
      });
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
