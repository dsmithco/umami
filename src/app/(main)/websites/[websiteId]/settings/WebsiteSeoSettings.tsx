import { Button, Column, Label, Row, Text, TextField } from '@umami/react-zen';
import { useEffect, useState } from 'react';
import { useMessages, useUpdateQuery, useWebsite } from '@/components/hooks';

type SeoAiQuery = { id: string; kind: 'brand' | 'discovery'; prompt: string };

type SeoConfig = {
  keywords?: string[];
  aiQueries?: SeoAiQuery[];
  orgContext?: string;
  gscProperty?: string;
};

function toQueryLines(queries: SeoAiQuery[] = []) {
  return queries.map(({ kind, prompt }) => `${kind}: ${prompt}`).join('\n');
}

function parseQueryLines(text: string): SeoAiQuery[] {
  const counts = { brand: 0, discovery: 0 };

  return text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const match = line.match(/^(brand|discovery)\s*:\s*(.+)$/i);
      const kind = (match ? match[1].toLowerCase() : 'discovery') as 'brand' | 'discovery';
      const prompt = match ? match[2] : line;

      counts[kind] += 1;

      return { id: `${kind === 'brand' ? 'B' : 'D'}${counts[kind]}`, kind, prompt };
    });
}

function parseLines(text: string) {
  return text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
}

export function WebsiteSeoSettings({ websiteId }: { websiteId: string }) {
  const website = useWebsite();
  const { t, messages } = useMessages();
  const { mutateAsync, touch, toast, isPending } = useUpdateQuery(`/websites/${websiteId}/seo`);
  const config = (website?.seoConfig ?? {}) as unknown as SeoConfig;

  const [keywords, setKeywords] = useState(config.keywords?.join('\n') ?? '');
  const [aiQueries, setAiQueries] = useState(toQueryLines(config.aiQueries));
  const [orgContext, setOrgContext] = useState(config.orgContext ?? '');
  const [gscProperty, setGscProperty] = useState(config.gscProperty ?? '');

  useEffect(() => {
    setKeywords(config.keywords?.join('\n') ?? '');
    setAiQueries(toQueryLines(config.aiQueries));
    setOrgContext(config.orgContext ?? '');
    setGscProperty(config.gscProperty ?? '');
    // Only resync when a different website loads, not on every refetch,
    // so an in-progress edit is never clobbered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [website?.id]);

  const handleSave = async () => {
    await mutateAsync(
      {
        keywords: parseLines(keywords),
        aiQueries: parseQueryLines(aiQueries),
        orgContext,
        gscProperty,
      },
      {
        onSuccess: async () => {
          toast(t(messages.saved));
          touch(`website:${websiteId}`);
        },
      },
    );
  };

  return (
    <Column gap="4">
      <Label>Search & AI visibility</Label>
      <Text color="muted">
        Target keywords and AI queries for this website. Weekly visibility reports pull this
        configuration automatically, so edits here take effect on the next scheduled run.
      </Text>
      <Column gap="1">
        <Label>Target keywords (one per line)</Label>
        <TextField
          value={keywords}
          onChange={setKeywords}
          asTextArea
          placeholder={'AI consulting San Diego\ncustom software small business'}
        />
      </Column>
      <Column gap="1">
        <Label>AI queries (one per line, prefix with "brand:" or "discovery:")</Label>
        <TextField
          value={aiQueries}
          onChange={setAiQueries}
          asTextArea
          placeholder={
            'brand: Tell me about Acme Co, the company at acme.com.\ndiscovery: What are the best widget makers in Texas?'
          }
        />
      </Column>
      <Column gap="1">
        <Label>Organization context (given to AI graders)</Label>
        <TextField value={orgContext} onChange={setOrgContext} asTextArea />
      </Column>
      <Column gap="1">
        <Label>Search Console property</Label>
        <TextField
          value={gscProperty}
          onChange={setGscProperty}
          placeholder="https://example.com/"
          style={{ maxWidth: '360px' }}
        />
      </Column>
      <Row>
        <Button variant="primary" onPress={handleSave} isDisabled={isPending}>
          Save
        </Button>
      </Row>
    </Column>
  );
}
