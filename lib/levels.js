// Stand-in, see CONTRACT.md. Numbers the rows that have no number; saves by itself when it changed something.
export function levels(data, file, save) {
  let changed = false;
  for (const card of data.cards || []) {
    (card.rows || []).forEach((row, i) => {
      if (!row.rowNo) { row.rowNo = `${card.id}-${i + 1}`; changed = true; }
    });
  }
  if (changed) save(data, file);
  return changed;
}
