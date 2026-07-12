import { z } from 'zod';
import { parseRequest } from '@/lib/request';
import { badRequest, json, serverError, unauthorized } from '@/lib/response';
import { canUpdateWebsite } from '@/permissions';
import { getWebsite } from '@/queries/prisma';

const schema = z.object({
  engine: z.enum(['visibility', 'submission', 'inform', 'stats']),
});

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

  const webhookUrl = process.env.SEO_REPORT_WEBHOOK_URL;
  const webhookSecret = process.env.SEO_REPORT_WEBHOOK_SECRET;

  if (!webhookUrl || !webhookSecret) {
    return badRequest({ message: 'Report webhook is not configured on this server.' });
  }

  const website = await getWebsite(websiteId);

  if (!website) {
    return badRequest({ message: 'Website not found.' });
  }

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-report-secret': webhookSecret,
    },
    body: JSON.stringify({
      engine: body.engine,
      umamiSiteId: websiteId,
      site: website.domain,
      client: website.name,
    }),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);

  if (!res?.ok) {
    return serverError(`Report webhook request failed${res ? ` (${res.status})` : ''}.`);
  }

  return json({ ok: true, engine: body.engine });
}
