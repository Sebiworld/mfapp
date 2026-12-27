import { useCallback, useState } from "react";
import { AccountRowId, AccountRows } from "./accountRows";

/**
 * State of the rows: at most one form is open.
 * @returns The state and what changes it.
 */
export const useAccountRows = (): AccountRows => {
  const [openRow, setOpenRow] = useState<AccountRowId | null>(null);
  const [busyRow, setBusyRow] = useState<AccountRowId | null>(null);
  const [done, setDone] = useState<AccountRows["done"]>(null);

  const open = useCallback((row: AccountRowId) => {
    setDone(null);
    setOpenRow(row);
  }, []);

  const close = useCallback(() => setOpenRow(null), []);

  const finish = useCallback((row: AccountRowId, text: string) => {
    setDone({ row, text });
    setOpenRow((current) => (current === row ? null : current));
  }, []);

  const setBusy = useCallback((row: AccountRowId, isBusy: boolean) => {
    setBusyRow((current) => {
      if (isBusy) {
        return row;
      }

      return current === row ? null : current;
    });
  }, []);

  return { openRow, busyRow, done, open, close, finish, setBusy };
};
