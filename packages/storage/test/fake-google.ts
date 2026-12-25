type Value = string | number | boolean;
interface CellData {
  userEnteredValue?: { stringValue?: string; numberValue?: number; boolValue?: boolean };
}

const read = ({ userEnteredValue: value }: CellData): Value =>
  value?.stringValue ?? value?.numberValue ?? value?.boolValue ?? '';

export function createFakeGoogle() {
  const sheets = new Map<number, { title: string; rows: Value[][] }>([[0, { title: 'Sheet1', rows: [] }]]);
  const files: { id: string }[] = [];
  const state = { requests: 0, failWrites: false, failures: [] as Response[] };

  const fetcher = (async (input: string, init: RequestInit) => {
    state.requests += 1;
    const failure = state.failures.shift();
    if (failure) return failure;
    const url = new URL(input);
    const body = init.body ? JSON.parse(init.body as string) : null;
    if (url.pathname === '/drive/v3/files') {
      if (!body) return Response.json({ files: files.slice(0, 1) });
      const file = { id: `sheet${files.length + 1}` };
      files.push(file);
      return Response.json(file);
    }
    if (url.pathname.endsWith(':batchUpdate')) {
      if (state.failWrites) return new Response(null, { status: 503 });
      for (const request of body.requests) {
        if (request.addSheet) {
          const { sheetId, title } = request.addSheet.properties;
          sheets.set(sheetId, { title, rows: [] });
        }
        const toRows = (rows: { values: CellData[] }[]) => rows.map((row) => row.values.map(read));
        if (request.updateCells) {
          const { start, rows } = request.updateCells;
          sheets.get(start.sheetId)!.rows.splice(start.rowIndex, rows.length, ...toRows(rows));
        }
        if (request.appendCells) sheets.get(request.appendCells.sheetId)!.rows.push(...toRows(request.appendCells.rows));
      }
      return Response.json({});
    }
    if (url.pathname.endsWith('/values:batchGet')) {
      const byTitle = new Map([...sheets.values()].map((sheet) => [sheet.title, sheet.rows]));
      const valueRanges = url.searchParams.getAll('ranges').map((range) => ({
        values: byTitle.get(range.slice(1, -1))?.map((row) => row.slice(0, row.findLastIndex((value) => value !== '') + 1)),
      }));
      return Response.json({ valueRanges });
    }
    return Response.json({ sheets: [...sheets.values()].map(({ title }) => ({ properties: { title } })) });
  }) as unknown as typeof fetch;

  return { fetcher, files, sheets, state };
}
