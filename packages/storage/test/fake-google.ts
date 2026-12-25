type Value = string | number | boolean;
interface CellData {
  userEnteredValue?: { stringValue?: string; numberValue?: number; boolValue?: boolean };
}

const read = ({ userEnteredValue: value }: CellData): Value =>
  value?.stringValue ?? value?.numberValue ?? value?.boolValue ?? '';

export function createFakeGoogle() {
  const sheets = new Map<number, { title: string; rows: Value[][] }>([[0, { title: 'Sheet1', rows: [] }]]);
  const state = { requests: 0, failWrites: false };

  const fetcher = (async (input: string, init: RequestInit) => {
    state.requests += 1;
    const url = new URL(input);
    const body = init.body ? JSON.parse(init.body as string) : null;
    if (url.pathname === '/drive/v3/files') return Response.json(body ? { id: 'sheet' } : { files: [] });
    if (url.pathname.endsWith(':batchUpdate')) {
      if (state.failWrites) return new Response(null, { status: 503 });
      for (const request of body.requests) {
        if (request.addSheet) {
          const { sheetId, title } = request.addSheet.properties;
          sheets.set(sheetId, { title, rows: [] });
        }
        const append = request.updateCells
          ? { sheetId: request.updateCells.start.sheetId, rows: request.updateCells.rows }
          : request.appendCells;
        if (append) {
          sheets.get(append.sheetId)!.rows.push(...append.rows.map((row: { values: CellData[] }) => row.values.map(read)));
        }
      }
      return Response.json({});
    }
    if (url.pathname.endsWith('/values:batchGet')) {
      const byTitle = new Map([...sheets.values()].map((sheet) => [sheet.title, sheet.rows]));
      return Response.json({ valueRanges: url.searchParams.getAll('ranges').map((title) => ({ values: byTitle.get(title) })) });
    }
    return Response.json({ sheets: [...sheets.values()].map(({ title }) => ({ properties: { title } })) });
  }) as unknown as typeof fetch;

  return { fetcher, sheets, state };
}
