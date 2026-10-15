import type { MetadataRoute } from 'next';
import { getProjects } from '@/lib/projects';
import { absoluteUrl } from '@/lib/seo';
export const dynamic = 'force-static';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [{ url: absoluteUrl('/') }, ...(await getProjects()).map(p => ({ url: absoluteUrl(`/work/${p.slug}/`) }))];
}
