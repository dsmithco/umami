import type { Metadata } from 'next';
import { SeoPage } from './SeoPage';

export default async function ({ params }: { params: Promise<{ websiteId: string }> }) {
  const { websiteId } = await params;

  return <SeoPage websiteId={websiteId} />;
}

export const metadata: Metadata = {
  title: 'Search & AI',
};
