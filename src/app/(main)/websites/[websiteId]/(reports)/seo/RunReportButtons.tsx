import { Button, Row, Text } from '@umami/react-zen';
import { useState } from 'react';
import { Panel } from '@/components/common/Panel';
import { useUpdateQuery } from '@/components/hooks';

const REPORTS = [
  {
    engine: 'visibility',
    label: 'Run visibility report',
    started:
      'Visibility report started. Search rankings and AI results will appear here in a few minutes.',
  },
  {
    engine: 'submission',
    label: 'Run search submission',
    started: 'Search submission started. Results will appear here in a few minutes.',
  },
] as const;

export function RunReportButtons({ websiteId }: { websiteId: string }) {
  const { mutateAsync, isPending, toast } = useUpdateQuery(`/websites/${websiteId}/seo/run`);
  const [running, setRunning] = useState<string | null>(null);

  const handleRun = async (engine: string, started: string) => {
    setRunning(engine);

    try {
      await mutateAsync({ engine });
      toast(started);
    } catch (error: any) {
      toast(error?.message || 'Failed to start the report run.');
    } finally {
      setRunning(null);
    }
  };

  return (
    <Panel>
      <Row justifyContent="space-between" alignItems="center" gap="6" wrap="wrap">
        <Text color="muted">
          Reports run automatically each week using the keywords and AI queries from this
          website&apos;s settings. You can also trigger a run now.
        </Text>
        <Row gap="3">
          {REPORTS.map(({ engine, label, started }) => (
            <Button
              key={engine}
              variant={engine === 'visibility' ? 'primary' : undefined}
              onPress={() => handleRun(engine, started)}
              isDisabled={isPending}
            >
              {running === engine ? 'Starting…' : label}
            </Button>
          ))}
        </Row>
      </Row>
    </Panel>
  );
}
