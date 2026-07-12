import { z } from 'zod';
import type { Prisma } from '@/generated/prisma/client';
import { parseRequest } from '@/lib/request';
import { badRequest, json, unauthorized } from '@/lib/response';
import { canUpdateWebsite, canViewWebsite } from '@/permissions';
import { getWebsite, updateWebsite } from '@/queries/prisma';

const aiQuerySchema = z.object({
  id: z.string().max(50),
  kind: z.enum(['brand', 'discovery']),
  prompt: z.string().max(2000),
});

const schema = z.object({
  keywords: z.array(z.string().max(200)).max(100).optional(),
  aiQueries: z.array(aiQuerySchema).max(100).optional(),
  orgContext: z.string().max(10000).optional(),
  brief: z.string().max(20000).optional(),
  gscProperty: z.string().max(500).optional(),
  engines: z.array(z.string().max(50)).max(10).optional(),
  matchDomains: z.array(z.string().max(200)).max(20).optional(),
  sitemaps: z.array(z.string().max(500)).max(20).optional(),
  indexNowKey: z.string().max(100).optional(),
  localFocus: z.boolean().optional(),
  gscConnected: z.boolean().optional(),
  notes: z.string().max(10000).optional(),
  reportRecipients: z.array(z.string().email().max(320)).max(20).optional(),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ websiteId: string }> },
) {
  const { auth, error } = await parseRequest(request);

  if (error) {
    return error();
  }

  const { websiteId } = await params;

  if (!(await canViewWebsite(auth, websiteId))) {
    return unauthorized();
  }

  const website = await getWebsite(websiteId);

  if (!website) {
    return badRequest({ message: 'Website not found.' });
  }

  return json((website.seoConfig as Prisma.JsonObject) ?? {});
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ websiteId: string }> },
) {
  const { auth, body, error } = await parseRequest(request, schema);

  if (error) {
    return error();
  }

  const { websiteId } = await params;

  if (!(await canUpdateWebsite(auth, websiteId))) {
    return unauthorized();
  }

  const website = await getWebsite(websiteId);

  if (!website) {
    return badRequest({ message: 'Website not found.' });
  }

  const current = (website.seoConfig as Prisma.JsonObject) ?? {};
  const next = { ...current, ...body };

  await updateWebsite(websiteId, {
    seoConfig: next as Prisma.InputJsonObject,
  });

  return json(next);
}
