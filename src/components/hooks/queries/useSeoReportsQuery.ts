import type { ReactQueryOptions } from '@/lib/types';
import { useApi } from '../useApi';

export interface SeoRanking {
  date: string;
  keyword: string;
  engine: string;
  found: number;
  position: number;
}

export interface SeoAiResult {
  date: string;
  probe: string;
  model: string;
  mentioned: number;
  position: number | null;
  accuracy?: string | null;
}

export interface SeoSubmission {
  date: string;
  urlsSubmitted: number;
  indexnowAccepted: number;
  robotsOk: number;
  llmsTxtOk: number;
}

export interface SeoSubmissionUrl {
  date: string;
  url: string;
  engine: string;
  accepted: number;
}

export interface SeoGscWeek {
  weekStart: string;
  clicks: number;
  impressions: number;
}

export interface SeoReadinessGrade {
  score: number;
  grade: string;
}

export interface SeoReadinessRun {
  date: string;
  overall: SeoReadinessGrade;
  categories: Record<string, SeoReadinessGrade>;
}

export interface SeoReportsData {
  rankings: SeoRanking[];
  awareness: SeoAiResult[];
  discovery: SeoAiResult[];
  submissions: SeoSubmission[];
  submissionUrls: SeoSubmissionUrl[];
  rollups: { date: string; data: Record<string, string | number> }[];
  gscWeekly: SeoGscWeek[];
  readiness: SeoReadinessRun[];
}

export function useSeoReportsQuery(
  websiteId: string,
  params: { startAt: number; endAt: number },
  options?: ReactQueryOptions,
) {
  const { get, useQuery } = useApi();

  return useQuery<SeoReportsData>({
    queryKey: ['websites:seo-reports', { websiteId, ...params }],
    queryFn: () => get(`/websites/${websiteId}/seo/reports`, { ...params }),
    enabled: !!websiteId,
    ...options,
  });
}
