import { Column, Grid, Text } from '@umami/react-zen';
import { colord } from 'colord';
import { useCallback, useMemo } from 'react';
import { BarChart } from '@/components/charts/BarChart';
import { Panel } from '@/components/common/Panel';
import { type SeoGscWeek, useLocale } from '@/components/hooks';
import { renderDateLabels } from '@/lib/charts';
import { CHART_COLORS } from '@/lib/constants';
import { generateTimeSeries } from '@/lib/date';

// Google Search Console clicks/impressions per week over the report window.
// Data is the deep GSC history piped through the reports API (data.gscWeekly);
// clicks and impressions sit on very different scales, so each gets its own
// chart rather than grouped bars on one axis.
export function GscTrends({
  gscWeekly,
  startAt,
  endAt,
}: {
  gscWeekly: SeoGscWeek[];
  startAt: number;
  endAt: number;
}) {
  const { locale, dateLocale } = useLocale();

  const { clicksData, impressionsData, hasData } = useMemo(() => {
    const startDate = new Date(startAt);
    const endDate = new Date(endAt);

    const makeDataset = (key: 'clicks' | 'impressions', label: string, color: string) => {
      const points = gscWeekly.map(week => ({ x: `${week.weekStart}T12:00:00`, y: week[key] }));
      const base = colord(color);

      return {
        datasets: [
          {
            label,
            data: generateTimeSeries(points, startDate, endDate, 'week', dateLocale),
            lineTension: 0,
            backgroundColor: base.alpha(0.6).toRgbString(),
            borderColor: base.alpha(0.7).toRgbString(),
            borderWidth: 1,
          },
        ],
      };
    };

    return {
      clicksData: makeDataset('clicks', 'Clicks', CHART_COLORS[0]),
      impressionsData: makeDataset('impressions', 'Impressions', CHART_COLORS[2]),
      hasData: gscWeekly.some(week => week.clicks > 0 || week.impressions > 0),
    };
  }, [gscWeekly, startAt, endAt, dateLocale]);

  const renderXLabel = useCallback(renderDateLabels('week', locale), [locale]);

  return (
    <Panel
      title="Search traffic"
      description="Clicks and impressions from Google Search Console, per week."
    >
      {hasData ? (
        <Grid columns={{ base: '1fr', lg: '1fr 1fr' }} gap="6">
          <Column gap="2">
            <Text weight="bold">Clicks per week</Text>
            <BarChart
              chartData={clicksData}
              minDate={new Date(startAt)}
              maxDate={new Date(endAt)}
              unit="week"
              renderXLabel={renderXLabel}
              height="280px"
            />
          </Column>
          <Column gap="2">
            <Text weight="bold">Impressions per week</Text>
            <BarChart
              chartData={impressionsData}
              minDate={new Date(startAt)}
              maxDate={new Date(endAt)}
              unit="week"
              renderXLabel={renderXLabel}
              height="280px"
            />
          </Column>
        </Grid>
      ) : (
        <Text color="muted">
          No Search Console clicks or impressions in this window yet. Connect Search Console and set
          the property in settings; data appears a few days after verification.
        </Text>
      )}
    </Panel>
  );
}
