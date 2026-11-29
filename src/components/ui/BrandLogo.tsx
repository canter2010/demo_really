import { site } from '@/config/site';

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span className="brand-lockup" role="img" aria-label={site.name}>
        <span className="brand-mark" aria-hidden="true" />
      </span>
    </span>
  );
}
