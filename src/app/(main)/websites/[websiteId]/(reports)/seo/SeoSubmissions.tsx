import { Column, DataColumn, DataTable, Text } from '@umami/react-zen';
import { useMemo } from 'react';
import { ExternalLink } from '@/components/common/ExternalLink';
import { Panel } from '@/components/common/Panel';
import type { SeoSubmission, SeoSubmissionUrl } from '@/components/hooks';
import { formatDay, groupRuns } from './lib';

const MAX_ROWS = 20;
const MAX_URLS = 100;

const ENGINE_LABELS: Record<string, string> = {
  google: 'Google',
  bing: 'Bing',
  duckduckgo: 'DuckDuckGo',
  indexnow: 'IndexNow',
};

function Status({ ok, okLabel, failLabel }: { ok: number; okLabel: string; failLabel: string }) {
  return <Text color={ok ? undefined : 'muted'}>{ok ? okLabel : failLabel}</Text>;
}

export function SeoSubmissions({
  submissions,
  submissionUrls = [],
}: {
  submissions: SeoSubmission[];
  submissionUrls?: SeoSubmissionUrl[];
}) {
  const rows = useMemo(
    () =>
      [...submissions]
        .sort((a, b) => +new Date(b.date) - +new Date(a.date))
        .slice(0, MAX_ROWS)
        .map((submission, id) => ({ id, ...submission })),
    [submissions],
  );

  const latestUrls = useMemo(() => {
    const latest = groupRuns(submissionUrls).at(-1);

    if (!latest) {
      return null;
    }

    return {
      day: latest.day,
      total: latest.items.length,
      rows: latest.items.slice(0, MAX_URLS).map((item, id) => ({ id, ...item })),
    };
  }, [submissionUrls]);

  if (!rows.length && !latestUrls) {
    return null;
  }

  return (
    <Panel
      title="Search & AI submissions"
      description="URL submissions to search engines via IndexNow, plus checks that robots.txt and llms.txt (the file AI crawlers read) are in place."
    >
      <Column gap="6">
        {rows.length > 0 && (
          <DataTable data={rows}>
            <DataColumn id="date" label="Date">
              {(row: any) => formatDay(row.date)}
            </DataColumn>
            <DataColumn id="urls" label="URLs submitted">
              {(row: any) => row.urlsSubmitted}
            </DataColumn>
            <DataColumn id="indexnow" label="IndexNow">
              {(row: any) => (
                <Status ok={row.indexnowAccepted} okLabel="Accepted" failLabel="Not accepted" />
              )}
            </DataColumn>
            <DataColumn id="robots" label="robots.txt">
              {(row: any) => <Status ok={row.robotsOk} okLabel="OK" failLabel="Missing" />}
            </DataColumn>
            <DataColumn id="llms" label="llms.txt">
              {(row: any) => <Status ok={row.llmsTxtOk} okLabel="OK" failLabel="Missing" />}
            </DataColumn>
          </DataTable>
        )}

        {latestUrls && (
          <Column gap="3">
            <Text weight="bold">
              Submitted URLs{' '}
              <Text color="muted">
                ({latestUrls.total} on {formatDay(latestUrls.day)})
              </Text>
            </Text>
            <DataTable data={latestUrls.rows}>
              <DataColumn id="url" label="URL" width="4fr">
                {(row: any) => <ExternalLink href={row.url}>{row.url}</ExternalLink>}
              </DataColumn>
              <DataColumn id="engine" label="Engine">
                {(row: any) => ENGINE_LABELS[row.engine] ?? row.engine ?? '—'}
              </DataColumn>
              <DataColumn id="accepted" label="Status">
                {(row: any) => <Status ok={row.accepted} okLabel="Accepted" failLabel="Pending" />}
              </DataColumn>
            </DataTable>
            {latestUrls.total > MAX_URLS && (
              <Text color="muted">
                Showing the first {MAX_URLS} of {latestUrls.total} URLs.
              </Text>
            )}
          </Column>
        )}
      </Column>
    </Panel>
  );
}
