import { z } from 'zod';
import { getQueryFilters, parseRequest } from '@/lib/request';
import { json, unauthorized } from '@/lib/response';
import { canViewWebsite } from '@/permissions';
import { getSeoReportEvents, type SeoReportEventRow } from '@/queries/sql';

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
  const rows = await getSeoReportEvents(websiteId, filters);
  const events = pivot(rows);

  const byName = (name: string) => events.filter(event => event.name === name);

  return json({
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
    rollups: byName('visibility_report').map(({ date, data }) => ({ date, data })),
  });
}
