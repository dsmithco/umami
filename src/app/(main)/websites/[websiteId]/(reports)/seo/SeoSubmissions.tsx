import { DataColumn, DataTable, Text } from '@umami/react-zen';
import { useMemo } from 'react';
import { Panel } from '@/components/common/Panel';
import type { SeoSubmission } from '@/components/hooks';
import { formatDay } from './lib';

const MAX_ROWS = 20;

function Status({ ok, okLabel, failLabel }: { ok: number; okLabel: string; failLabel: string }) {
  return <Text color={ok ? undefined : 'muted'}>{ok ? okLabel : failLabel}</Text>;
}

export function SeoSubmissions({ submissions }: { submissions: SeoSubmission[] }) {
  const rows = useMemo(
    () =>
      [...submissions]
        .sort((a, b) => +new Date(b.date) - +new Date(a.date))
        .slice(0, MAX_ROWS)
        .map((submission, id) => ({ id, ...submission })),
    [submissions],
  );

  if (!rows.length) {
    return null;
  }

  return (
    <Panel
      title="Search & AI submissions"
      description="URL submissions to search engines via IndexNow, plus checks that robots.txt and llms.txt (the file AI crawlers read) are in place."
    >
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
    </Panel>
  );
}
