import { DataColumn, DataTable, Row, Text } from '@umami/react-zen';
import { useMemo } from 'react';
import { Panel } from '@/components/common/Panel';
import type { SeoRanking } from '@/components/hooks';
import { formatDay, groupRuns } from './lib';

const ENGINE_LABELS: Record<string, string> = {
  google: 'Google',
  bing: 'Bing',
  duckduckgo: 'DuckDuckGo',
};

interface RankCell {
  position: number;
  found: number;
  delta: number | null;
}

export function SearchRankings({ rankings }: { rankings: SeoRanking[] }) {
  const { rows, engines, lastDay } = useMemo(() => {
    const runs = groupRuns(rankings);
    const latest = runs.at(-1);
    const previous = runs.at(-2);

    if (!latest) {
      return { rows: [], engines: [], lastDay: null };
    }

    const engines = [...new Set(latest.items.map(({ engine }) => engine))];
    const keywords = [...new Set(latest.items.map(({ keyword }) => keyword))];

    const find = (run: typeof latest, keyword: string, engine: string) =>
      run?.items.find(item => item.keyword === keyword && item.engine === engine);

    const rows = keywords.map(keyword => {
      const cells: Record<string, RankCell | null> = {};

      for (const engine of engines) {
        const current = find(latest, keyword, engine);
        const before = find(previous, keyword, engine);

        cells[engine] = current
          ? {
              position: current.position,
              found: current.found,
              delta: current.found && before?.found ? before.position - current.position : null,
            }
          : null;
      }

      return { keyword, cells };
    });

    return { rows, engines, lastDay: latest.day };
  }, [rankings]);

  if (!rows.length) {
    return null;
  }

  return (
    <Panel
      title="Search rankings"
      description={`Organic search position for each tracked keyword. Last checked ${formatDay(lastDay)}.`}
    >
      <DataTable data={rows}>
        <DataColumn id="keyword" label="Keyword" width="2fr">
          {(row: any) => row.keyword}
        </DataColumn>
        {engines.map(engine => (
          <DataColumn key={engine} id={engine} label={ENGINE_LABELS[engine] ?? engine}>
            {(row: any) => <RankValue cell={row.cells[engine]} />}
          </DataColumn>
        ))}
      </DataTable>
    </Panel>
  );
}

function RankValue({ cell }: { cell: RankCell | null }) {
  if (!cell || !cell.found) {
    return <Text color="muted">Not found</Text>;
  }

  return (
    <Row gap="2" alignItems="baseline">
      <Text weight="bold">#{cell.position}</Text>
      {cell.delta ? (
        <Text color="muted">{cell.delta > 0 ? `▲ ${cell.delta}` : `▼ ${-cell.delta}`}</Text>
      ) : null}
    </Row>
  );
}
