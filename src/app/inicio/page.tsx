import { redirect } from 'next/navigation';
import { StudioPage } from '@/components/home/StudioPage';
import { hasSession } from '@/lib/session';

export const metadata = { robots: { index: false } };

export default async function Home() {
  if (!(await hasSession())) redirect('/');
  return <StudioPage />;
}
