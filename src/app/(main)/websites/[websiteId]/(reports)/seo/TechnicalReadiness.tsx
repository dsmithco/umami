import { Column, DataColumn, DataTable, Row, Text } from '@umami/react-zen';
import { useMemo } from 'react';
import { Panel } from '@/components/common/Panel';
import type { SeoReadinessRun } from '@/components/hooks';
import { formatDay } from './lib';

const MAX_ROWS = 14;

const CATEGORIES: { key: string; label: string; help: string }[] = [
  {
    key: 'seo',
    label: 'SEO',
    help: 'Title, description, canonical, robots, sitemap, Search Console',
  },
  {
    key: 'social',
    label: 'Social',
    help: 'Open Graph tags, share image and its dimensions, Twitter card',
  },
  { key: 'ai', label: 'AI', help: 'llms.txt, named AI crawler rules, schema.org' },
  {
    key: 'security',
    label: 'Security',
    help: 'TLS, HSTS, nosniff, referrer policy, frame-ancestors, closed API doors',
  },
];

// Green above a B, amber through a D, red below. A letter alone reads as a
// score out of nothing; the colour is what makes a slide visible at a glance.
// The 600 shades are the ones that hold up on both the light and dark theme.
function toneFor(score: number) {
  if (score >= 80) {
    return 'green-600' as const;
  }

  return score >= 60 ? ('amber-600' as const) : ('red-600' as const);
}

function Grade({ grade, score }: { grade: string; score: number }) {
  return (
    <Row alignItems="baseline" gap="2">
      <Text size="3xl" weight="bold" color={toneFor(score)}>
        {grade}
      </Text>
      <Text color="muted">{score}</Text>
    </Row>
  );
}

export function TechnicalReadiness({ readiness }: { readiness: SeoReadinessRun[] }) {
  const runs = useMemo(
    () => [...(readiness ?? [])].sort((a, b) => +new Date(a.date) - +new Date(b.date)),
    [readiness],
  );

  const latest = runs.at(-1);
  const previous = runs.at(-2);

  // One row per day, the last run of that day. The harness can run the check
  // several times while somebody is fixing a site, and three identical dates
  // stacked in a table reads as a bug.
  const history = useMemo(() => {
    const byDay = new Map<string, SeoReadinessRun>();

    for (const run of runs) {
      byDay.set(new Date(run.date).toISOString().slice(0, 10), run);
    }

    return [...byDay.values()]
      .reverse()
      .slice(0, MAX_ROWS)
      .map((run, id) => ({ id, ...run }));
  }, [runs]);

  if (!latest) {
    return null;
  }

  const movement = previous ? latest.overall.score - previous.overall.score : null;

  return (
    <Panel
      title="Technical readiness"
      description="How well the site is set up to be found, shared and trusted. Scored from the checks bin/site-health.py runs against the live site, not from traffic."
    >
      <Column gap="6">
        <Row gap="9" wrap="wrap">
          <Column gap="1">
            <Text color="muted">Overall</Text>
            <Grade grade={latest.overall.grade} score={latest.overall.score} />
            <Text color="muted" size="xs">
              {formatDay(latest.date)}
              {movement !== null && movement !== 0
                ? `, ${movement > 0 ? 'up' : 'down'} ${Math.abs(movement)} since the run before`
                : ''}
            </Text>
          </Column>
          {CATEGORIES.filter(({ key }) => latest.categories[key]).map(({ key, label, help }) => (
            <Column key={key} gap="1">
              <Text color="muted">{label}</Text>
              <Grade grade={latest.categories[key].grade} score={latest.categories[key].score} />
              <Text color="muted" size="xs">
                {help}
              </Text>
            </Column>
          ))}
        </Row>

        {history.length > 1 && (
          <DataTable data={history}>
            <DataColumn id="date" label="Run">
              {(row: any) => formatDay(row.date)}
            </DataColumn>
            <DataColumn id="overall" label="Overall">
              {(row: any) => `${row.overall.grade} (${row.overall.score})`}
            </DataColumn>
            {CATEGORIES.map(({ key, label }) => (
              <DataColumn key={key} id={key} label={label}>
                {(row: any) =>
                  row.categories[key]
                    ? `${row.categories[key].grade} (${row.categories[key].score})`
                    : 'n/a'
                }
              </DataColumn>
            ))}
          </DataTable>
        )}
      </Column>
    </Panel>
  );
}
