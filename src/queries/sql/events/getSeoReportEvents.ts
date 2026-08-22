import { PRISMA, runQuery } from '@/lib/db';
import prisma from '@/lib/prisma';
import type { QueryFilters } from '@/lib/types';

const FUNCTION_NAME = 'getSeoReportEvents';

// Custom events emitted by the n8n visibility/submission report engines.
export const SEO_REPORT_EVENT_NAMES = [
  'visibility_report',
  'visibility_keyword',
  'ai_awareness',
  'ai_discovery',
  'search_submission',
  'search_submission_url',
  // Emitted by bin/site-health.py in the graysandtech-harness: one per site
  // per run, carrying a score and a letter for SEO, social, AI and security.
  'readiness_report',
] as const;

export interface SeoReportEventRow {
  eventId: string;
  eventName: string;
  createdAt: Date;
  dataKey: string;
  stringValue: string | null;
  numberValue: number | null;
}

export async function getSeoReportEvents(
  ...args: [websiteId: string, filters: QueryFilters]
): Promise<SeoReportEventRow[]> {
  return runQuery({
    [PRISMA]: () => relationalQuery(...args),
  });
}

async function relationalQuery(websiteId: string, filters: QueryFilters) {
  const { rawQuery, parseFilters } = prisma;
  const { queryParams } = parseFilters({ ...filters, websiteId });

  const eventNames = SEO_REPORT_EVENT_NAMES.map(name => `'${name}'`).join(',');

  return rawQuery(
    `
    select
      website_event.event_id as "eventId",
      website_event.event_name as "eventName",
      website_event.created_at as "createdAt",
      event_data.data_key as "dataKey",
      event_data.string_value as "stringValue",
      event_data.number_value as "numberValue"
    from website_event
    join event_data on event_data.website_event_id = website_event.event_id
    where website_event.website_id = {{websiteId::uuid}}
      and website_event.created_at between {{startDate}} and {{endDate}}
      and website_event.event_type = 2
      and website_event.event_name in (${eventNames})
    order by website_event.created_at asc
    limit 50000
    `,
    queryParams,
    FUNCTION_NAME,
  );
}
