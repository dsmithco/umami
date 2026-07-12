import { Column, DataColumn, DataTable, Grid, Text } from '@umami/react-zen';
import { colord } from 'colord';
import { useCallback, useMemo } from 'react';
import { BarChart } from '@/components/charts/BarChart';
import { Panel } from '@/components/common/Panel';
import { type SeoAiResult, useLocale, useWebsite } from '@/components/hooks';
import { renderDateLabels } from '@/lib/charts';
import { CHART_COLORS } from '@/lib/constants';
import { generateTimeSeries } from '@/lib/date';
import { formatDay, groupRuns } from './lib';

const MODEL_LABELS: Record<string, string> = {
  claude: 'Claude',
  chatgpt: 'ChatGPT',
  gemini: 'Gemini',
};

const ACCURACY_LABELS: Record<string, string> = {
  yes: 'accurate',
  partial: 'partially accurate',
  no: 'inaccurate',
};

interface ProbeRow {
  probe: string;
  prompt: string;
  cells: Record<string, SeoAiResult | undefined>;
}

function useProbeRows(results: SeoAiResult[], prompts: Map<string, string>) {
  return useMemo(() => {
    const latest = groupRuns(results).at(-1);

    if (!latest) {
      return { rows: [] as ProbeRow[], models: [] as string[], lastDay: null };
    }

    const models = [...new Set(latest.items.map(({ model }) => model))];
    const probes = [...new Set(latest.items.map(({ probe }) => probe))];

    const rows = probes.map(probe => {
      const cells: Record<string, SeoAiResult | undefined> = {};

      for (const model of models) {
        cells[model] = latest.items.find(item => item.probe === probe && item.model === model);
      }

      return { probe, prompt: prompts.get(probe) ?? probe, cells };
    });

    return { rows, models, lastDay: latest.day };
  }, [results, prompts]);
}

function ProbeTable({
  title,
  rows,
  models,
  renderCell,
}: {
  title: string;
  rows: ProbeRow[];
  models: string[];
  renderCell: (result: SeoAiResult | undefined) => string;
}) {
  if (!rows.length) {
    return null;
  }

  return (
    <Column gap="3">
      <Text weight="bold">{title}</Text>
      <DataTable data={rows}>
        <DataColumn id="prompt" label="Question" width="3fr">
          {(row: any) => row.prompt}
        </DataColumn>
        {models.map(model => (
          <DataColumn key={model} id={model} label={MODEL_LABELS[model] ?? model}>
            {(row: any) => {
              const value = renderCell(row.cells[model]);

              return <Text color={value === '—' ? 'muted' : undefined}>{value}</Text>;
            }}
          </DataColumn>
        ))}
      </DataTable>
    </Column>
  );
}

export function AiVisibility({
  awareness,
  discovery,
  startAt,
  endAt,
}: {
  awareness: SeoAiResult[];
  discovery: SeoAiResult[];
  startAt: number;
  endAt: number;
}) {
  const website = useWebsite();
  const { locale, dateLocale } = useLocale();

  const prompts = useMemo(() => {
    const queries = ((website?.seoConfig as any)?.aiQueries ?? []) as {
      id: string;
      prompt: string;
    }[];

    return new Map(queries.map(({ id, prompt }) => [id, prompt]));
  }, [website]);

  const awarenessTable = useProbeRows(awareness, prompts);
  const discoveryTable = useProbeRows(discovery, prompts);

  const chartData = useMemo(() => {
    const startDate = new Date(startAt);
    const endDate = new Date(endAt);

    const makeDataset = (results: SeoAiResult[], label: string, color: string) => {
      const points = groupRuns(results).map(({ day, items }) => ({
        x: `${day}T12:00:00`,
        y: Math.round((100 * items.filter(({ mentioned }) => mentioned).length) / items.length),
      }));
      const base = colord(color);

      return {
        label,
        data: generateTimeSeries(points, startDate, endDate, 'week', dateLocale),
        lineTension: 0,
        backgroundColor: base.alpha(0.6).toRgbString(),
        borderColor: base.alpha(0.7).toRgbString(),
        borderWidth: 1,
      };
    };

    return {
      datasets: [
        makeDataset(awareness, 'Brand awareness', CHART_COLORS[0]),
        makeDataset(discovery, 'Discovery', CHART_COLORS[1]),
      ],
    };
  }, [awareness, discovery, startAt, endAt, dateLocale]);

  const renderXLabel = useCallback(renderDateLabels('week', locale), [locale]);

  const lastDay = awarenessTable.lastDay ?? discoveryTable.lastDay;

  if (!lastDay) {
    return null;
  }

  return (
    <Panel
      title="AI visibility & awareness"
      description={`How AI assistants answer questions about your brand and your space. Last checked ${formatDay(lastDay)}.`}
    >
      <Column gap="6">
        <Column border="bottom" paddingBottom="6">
          <Text color="muted">
            Share of AI answers that mention this website, per weekly check.
          </Text>
          <BarChart
            chartData={chartData}
            minDate={new Date(startAt)}
            maxDate={new Date(endAt)}
            unit="week"
            renderXLabel={renderXLabel}
          />
        </Column>
        <Grid columns={{ base: '1fr', lg: '1fr 1fr' }} gap="6">
          <ProbeTable
            title="Brand awareness"
            rows={awarenessTable.rows}
            models={awarenessTable.models}
            renderCell={result => {
              if (!result || !result.mentioned) {
                return '—';
              }

              const accuracy = result.accuracy ? ACCURACY_LABELS[result.accuracy] : null;

              return accuracy ? `Mentioned, ${accuracy}` : 'Mentioned';
            }}
          />
          <ProbeTable
            title="Discovery & recommendations"
            rows={discoveryTable.rows}
            models={discoveryTable.models}
            renderCell={result => {
              if (!result || !result.mentioned) {
                return '—';
              }

              return result.position ? `Listed #${result.position}` : 'Mentioned';
            }}
          />
        </Grid>
      </Column>
    </Panel>
  );
}
