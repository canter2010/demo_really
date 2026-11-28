import Image from 'next/image';
import { site } from '@/config/site';

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span className="brand-lockup">
        <Image src="/logos/really-brand.webp" alt={site.name} width={680} height={170} className="theme-light-only h-auto w-full" />
        <Image src="/logos/really-blue.webp" alt={site.name} width={700} height={175} className="theme-dark-only h-auto w-full" />
      </span>
    </span>
  );
}
