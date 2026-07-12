export interface Run<T> {
  day: string;
  items: T[];
}

// Report engines emit one batch of events per run; group by calendar day
// since runs are at most daily.
export function groupRuns<T extends { date: string }>(items: T[]): Run<T>[] {
  const map = new Map<string, T[]>();

  for (const item of items) {
    const day = new Date(item.date).toISOString().slice(0, 10);

    if (!map.has(day)) {
      map.set(day, []);
    }

    map.get(day).push(item);
  }

  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, items]) => ({ day, items }));
}

export function formatDay(day: string) {
  return new Date(`${day.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
