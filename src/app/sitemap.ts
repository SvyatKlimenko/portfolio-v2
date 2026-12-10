import type { MetadataRoute } from 'next';
import { getProjects } from '@/lib/projects';
import { absoluteUrl } from '@/lib/seo';
import { labProjects } from '@/lib/lab';
export const dynamic = 'force-static';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [{ url: absoluteUrl('/') }, ...(await getProjects()).map(p => ({ url: absoluteUrl(`/work/${p.slug}/`) })), { url: absoluteUrl('/projects/') }, ...labProjects.map(p => ({ url: absoluteUrl(`/projects/${p.slug}/`) }))];
}
