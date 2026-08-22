'use client';
import { Column, Text } from '@umami/react-zen';
import { useMemo, useState } from 'react';
import { LoadingPanel } from '@/components/common/LoadingPanel';
import { Panel } from '@/components/common/Panel';
import { type SeoReportsData, useMessages, useSeoReportsQuery } from '@/components/hooks';
import { MetricCard } from '@/components/metrics/MetricCard';
import { MetricsBar } from '@/components/metrics/MetricsBar';
import { AiVisibility } from './AiVisibility';
import { GscTrends } from './GscTrends';
import { groupRuns } from './lib';
import { RunReportButtons } from './RunReportButtons';
import { SearchRankings } from './SearchRankings';
import { SeoSubmissions } from './SeoSubmissions';
import { TechnicalReadiness } from './TechnicalReadiness';

const WINDOW_DAYS = 180;

function getMetrics(data: SeoReportsData) {
  const aiResults = groupRuns([...data.awareness, ...data.discovery]).at(-1);
  const mentionRate = aiResults
    ? (100 * aiResults.items.filter(({ mentioned }) => mentioned).length) / aiResults.items.length
    : null;

  const bestRank = (engine: string) => {
    const run = groupRuns(data.rankings.filter(ranking => ranking.engine === engine)).at(-1);
    const positions = run?.items.filter(({ found }) => found).map(({ position }) => position);

    return positions?.length ? Math.min(...positions) : null;
  };

  const lastSubmission = groupRuns(data.submissions).at(-1)?.items.at(-1);

  return [
    {
      label: 'AI mention rate',
      value: mentionRate,
      formatValue: (n: number) => `${Math.round(n)}%`,
    },
    {
      label: 'Best Google rank',
      value: bestRank('google'),
      formatValue: (n: number) => `#${Math.round(n)}`,
    },
    {
      label: 'Best Bing rank',
      value: bestRank('bing'),
      formatValue: (n: number) => `#${Math.round(n)}`,
    },
    {
      label: 'URLs submitted',
      value: lastSubmission ? lastSubmission.urlsSubmitted : null,
      formatValue: (n: number) => `${Math.round(n)}`,
    },
  ].filter(({ value }) => value !== null);
}

export function SeoPage({ websiteId }: { websiteId: string }) {
  const [endAt] = useState(() => Date.now());
  const startAt = endAt - WINDOW_DAYS * 86400000;
  const { getErrorMessage } = useMessages();
  const { data, error, isLoading } = useSeoReportsQuery(websiteId, { startAt, endAt });

  const metrics = useMemo(() => (data ? getMetrics(data) : []), [data]);

  const isEmpty =
    !!data &&
    !data.rankings.length &&
    !data.awareness.length &&
    !data.discovery.length &&
    !data.submissions.length &&
    !data.readiness?.length &&
    !data.gscWeekly?.length;

  return (
    <Column gap="3">
      <RunReportButtons websiteId={websiteId} />
      <LoadingPanel
        data={data}
        isLoading={isLoading}
        error={getErrorMessage(error)}
        isEmpty={isEmpty}
        minHeight="300px"
        renderEmpty={() => (
          <Panel>
            <Text color="muted">
              No report data yet. Run a report above, or wait for the next scheduled run. Results
              from each run are stored as events and shown here.
            </Text>
          </Panel>
        )}
      >
        {data && (
          <Column gap="3">
            {metrics.length > 0 && (
              <MetricsBar>
                {metrics.map(({ label, value, formatValue }) => (
                  <MetricCard key={label} value={value} label={label} formatValue={formatValue} />
                ))}
              </MetricsBar>
            )}
            <TechnicalReadiness readiness={data.readiness ?? []} />
            <GscTrends gscWeekly={data.gscWeekly ?? []} startAt={startAt} endAt={endAt} />
            <SearchRankings rankings={data.rankings} startAt={startAt} endAt={endAt} />
            <AiVisibility
              awareness={data.awareness}
              discovery={data.discovery}
              startAt={startAt}
              endAt={endAt}
            />
            <SeoSubmissions submissions={data.submissions} submissionUrls={data.submissionUrls} />
          </Column>
        )}
      </LoadingPanel>
    </Column>
  );
}
