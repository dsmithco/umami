import { z } from 'zod';
import { getQueryFilters, parseRequest } from '@/lib/request';
import { json, unauthorized } from '@/lib/response';
import { canViewWebsite } from '@/permissions';
import { getWebsite } from '@/queries/prisma';
import { getSeoReportEvents, type SeoReportEventRow } from '@/queries/sql';

interface GscWeek {
  weekStart: string;
  clicks: number;
  impressions: number;
}

// Deep Google Search Console weekly history comes from the n8n gscd-backed
// endpoint (Umami stores only per-run snapshots as events; the ~26-week daily
// history lives behind Search Console). Degrades to [] if unconfigured or the
// endpoint is down, so the reports page never fails on it.
async function fetchGscWeekly(websiteId: string): Promise<GscWeek[]> {
  const url = process.env.SEO_GSC_WEBHOOK_URL;
  const secret = process.env.SEO_GSC_WEBHOOK_SECRET;

  if (!url || !secret) {
    return [];
  }

  const website = await getWebsite(websiteId);
  const seo = ((website?.seoConfig as Record<string, unknown>) ?? {}) as { gscProperty?: string };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-report-secret': secret },
    body: JSON.stringify({ gscProperty: seo.gscProperty, site: website?.domain, days: 182 }),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);

  if (!res?.ok) {
    return [];
  }

  const body = await res.json().catch(() => null);

  return body?.ok && Array.isArray(body.series) ? (body.series as GscWeek[]) : [];
}

interface SeoEvent {
  date: Date;
  data: Record<string, string | number>;
}

function pivot(rows: SeoReportEventRow[]) {
  const events = new Map<string, SeoEvent & { name: string }>();

  for (const row of rows) {
    let event = events.get(row.eventId);

    if (!event) {
      event = { name: row.eventName, date: row.createdAt, data: {} };
      events.set(row.eventId, event);
    }

    event.data[row.dataKey] =
      row.numberValue !== null ? Number(row.numberValue) : (row.stringValue ?? '');
  }

  return [...events.values()];
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ websiteId: string }> },
) {
  const schema = z.object({
    startAt: z.coerce.number().int(),
    endAt: z.coerce.number().int(),
  });

  const { auth, query, error } = await parseRequest(request, schema);

  if (error) {
    return error();
  }

  const { websiteId } = await params;

  if (!(await canViewWebsite(auth, websiteId))) {
    return unauthorized();
  }

  const filters = await getQueryFilters(query, websiteId);
  const [rows, gscWeekly] = await Promise.all([
    getSeoReportEvents(websiteId, filters),
    fetchGscWeekly(websiteId),
  ]);
  const events = pivot(rows);

  const byName = (name: string) => events.filter(event => event.name === name);

  return json({
    gscWeekly,
    rankings: byName('visibility_keyword').map(({ date, data }) => ({
      date,
      keyword: String(data.keyword ?? ''),
      engine: String(data.engine ?? ''),
      found: Number(data.found ?? 0),
      position: Number(data.position ?? 0),
    })),
    awareness: byName('ai_awareness').map(({ date, data }) => ({
      date,
      probe: String(data.probe ?? ''),
      model: String(data.model ?? ''),
      mentioned: Number(data.mentioned ?? 0),
      position: data.position !== undefined ? Number(data.position) : null,
      accuracy: data.accuracy !== undefined ? String(data.accuracy) : null,
    })),
    discovery: byName('ai_discovery').map(({ date, data }) => ({
      date,
      probe: String(data.probe ?? ''),
      model: String(data.model ?? ''),
      mentioned: Number(data.mentioned ?? 0),
      position: data.position !== undefined ? Number(data.position) : null,
    })),
    submissions: byName('search_submission').map(({ date, data }) => ({
      date,
      urlsSubmitted: Number(data.urls_submitted ?? 0),
      indexnowAccepted: Number(data.indexnow_accepted ?? 0),
      robotsOk: Number(data.robots_ok ?? 0),
      llmsTxtOk: Number(data.llms_txt_ok ?? 0),
    })),
    submissionUrls: byName('search_submission_url').map(({ date, data }) => ({
      date,
      url: String(data.url ?? ''),
      engine: String(data.engine ?? ''),
      accepted: Number(data.accepted ?? 0),
    })),
    rollups: byName('visibility_report').map(({ date, data }) => ({ date, data })),
    readiness: byName('readiness_report').map(({ date, data }) => ({
      date,
      overall: { score: Number(data.overall_score ?? 0), grade: String(data.overall_grade ?? '') },
      categories: ['seo', 'social', 'ai', 'security'].reduce(
        (acc, key) => {
          const score = data[`${key}_score`];

          if (score !== undefined) {
            acc[key] = { score: Number(score), grade: String(data[`${key}_grade`] ?? '') };
          }

          return acc;
        },
        {} as Record<string, { score: number; grade: string }>,
      ),
    })),
  });
}
