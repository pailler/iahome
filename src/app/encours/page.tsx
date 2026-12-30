import { redirect } from 'next/navigation';

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Ancienne URL worker — redirige vers le compte (message direct_access_denied). */
export default async function EncoursLegacyRedirect({ searchParams }: Props) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') qs.set(key, value);
    else if (Array.isArray(value)) value.forEach((v) => qs.append(key, v));
  }
  if (!qs.has('error')) qs.set('error', 'direct_access_denied');
  const query = qs.toString();
  redirect(query ? `/account?${query}` : '/account?error=direct_access_denied');
}