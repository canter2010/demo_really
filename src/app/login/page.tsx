import { redirect } from 'next/navigation';

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ created?: string }>;
}) {
  redirect((await searchParams).created === '1' ? '/?auth=login&created=1' : '/?auth=login');
}
