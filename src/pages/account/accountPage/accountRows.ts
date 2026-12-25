/** Rows of the account page that open a form. */
export type AccountRowId = "name" | "birthdate" | "email" | "password";

/** Which form is open and what the last one reported, shared by all rows. */
export interface AccountRows {
  openRow: AccountRowId | null;
  /** Row whose request is running. */
  busyRow: AccountRowId | null;
  done: { row: AccountRowId; text: string } | null;

  open: (row: AccountRowId) => void;
  close: () => void;
  /** Closes the row's form and reports its success there. */
  finish: (row: AccountRowId, text: string) => void;
  setBusy: (row: AccountRowId, isBusy: boolean) => void;
}

/** What every form in a row gets from it. */
export interface RowFormCallbacks {
  onCancel: () => void;
  onDone: (text: string) => void;
  onBusyChange: (isBusy: boolean) => void;
}

/**
 * Callbacks of the form in one row.
 * @param rows State of the page.
 * @param row The row.
 * @returns The callbacks.
 */
export const rowFormCallbacks = (
  rows: AccountRows,
  row: AccountRowId
): RowFormCallbacks => ({
  onCancel: rows.close,
  onDone: (text) => rows.finish(row, text),
  onBusyChange: (isBusy) => rows.setBusy(row, isBusy),
});
