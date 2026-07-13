import { Column, DataColumn, DataTable, Row, Text, useTheme } from '@umami/react-zen';
import { colord } from 'colord';
import { useCallback, useMemo } from 'react';
import { Chart } from '@/components/charts/Chart';
import { Panel } from '@/components/common/Panel';
import { type SeoRanking, useLocale } from '@/components/hooks';
import { getThemeColors } from '@/lib/colors';
import { CHART_COLORS } from '@/lib/constants';
import { DATE_FORMATS, formatDate, generateTimeSeries } from '@/lib/date';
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

export function SearchRankings({
  rankings,
  startAt,
  endAt,
}: {
  rankings: SeoRanking[];
  startAt: number;
  endAt: number;
}) {
  const { theme } = useTheme();
  const { locale, dateLocale } = useLocale();
  const { colors } = useMemo(() => getThemeColors(theme), [theme]);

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

  // Average organic position per engine, per weekly check, across the window.
  const chartData = useMemo(() => {
    const startDate = new Date(startAt);
    const endDate = new Date(endAt);
    const trendEngines = [...new Set(rankings.map(({ engine }) => engine))];

    const datasets = trendEngines.map((engine, i) => {
      const points = groupRuns(rankings.filter(ranking => ranking.engine === engine))
        .map(({ day, items }) => {
          const found = items.filter(item => item.found);

          if (!found.length) {
            return null;
          }

          const avg = found.reduce((sum, item) => sum + item.position, 0) / found.length;

          return { x: `${day}T12:00:00`, y: Math.round(avg * 10) / 10 };
        })
        .filter((point): point is { x: string; y: number } => point !== null);

      const base = colord(CHART_COLORS[i % CHART_COLORS.length]);

      return {
        label: ENGINE_LABELS[engine] ?? engine,
        data: generateTimeSeries(points, startDate, endDate, 'week', dateLocale),
        borderColor: base.toRgbString(),
        backgroundColor: base.alpha(0.1).toRgbString(),
        pointBackgroundColor: base.toRgbString(),
        borderWidth: 2,
        pointRadius: 3,
        tension: 0.3,
        spanGaps: true,
      };
    });

    return { datasets };
  }, [rankings, startAt, endAt, dateLocale]);

  const suggestedMax = useMemo(() => {
    const positions = chartData.datasets.flatMap(({ data }) =>
      data.map(({ y }) => y).filter((y): y is number => y != null),
    );

    return positions.length ? Math.max(10, Math.ceil(Math.max(...positions) / 5) * 5) : 10;
  }, [chartData]);

  const renderXLabel = useCallback(
    (_label: string, index: number, values: any[]) =>
      formatDate(new Date(values[index].value), 'MMM d', locale),
    [locale],
  );

  const chartOptions: any = useMemo(() => {
    return {
      scales: {
        x: {
          type: 'timeseries',
          min: formatDate(new Date(startAt), DATE_FORMATS.week, locale),
          max: formatDate(new Date(endAt), DATE_FORMATS.week, locale),
          offset: true,
          time: { unit: 'week' },
          grid: { display: false },
          border: { color: colors.chart.line },
          ticks: {
            color: colors.chart.text,
            autoSkip: true,
            maxRotation: 0,
            callback: renderXLabel,
          },
        },
        y: {
          reverse: true,
          min: 1,
          suggestedMax,
          grid: { color: colors.chart.line },
          border: { color: colors.chart.line },
          ticks: {
            color: colors.chart.text,
            precision: 0,
            callback: (value: number) => `#${value}`,
          },
        },
      },
    };
  }, [colors, locale, startAt, endAt, renderXLabel, suggestedMax]);

  const hasTrend = chartData.datasets.some(({ data }) => data.some(({ y }) => y != null));

  if (!rows.length && !hasTrend) {
    return null;
  }

  return (
    <Panel
      title="Search rankings"
      description={
        lastDay
          ? `Organic search position for each tracked keyword. Last checked ${formatDay(lastDay)}.`
          : 'Organic search position for each tracked keyword over time.'
      }
    >
      <Column gap="6">
        {hasTrend && (
          <Column border="bottom" paddingBottom="6" gap="2">
            <Text color="muted">Average organic position per weekly check. Higher is better.</Text>
            <Chart type="line" chartData={chartData} chartOptions={chartOptions} height="280px" />
          </Column>
        )}
        {rows.length > 0 && (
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
        )}
      </Column>
    </Panel>
  );
}

function RankValue({ cell }: { cell: RankCell | null }) {
  if (!cell?.found) {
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
