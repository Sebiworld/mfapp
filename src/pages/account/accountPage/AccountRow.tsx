import { ReactElement, ReactNode, useEffect, useId, useRef } from "react";
import { Box, Button } from "@mui/material";
import { useTranslation } from "react-i18next";
import { AccountRowId, AccountRows } from "./accountRows";

export interface AccountRowProps {
  id: AccountRowId;
  rows: AccountRows;
  label: string;
  value: ReactNode;
  /** `false` for a value that cannot be changed here. */
  isEditable?: boolean;
  /** Nothing stored yet, so the button offers to add it. */
  isEmpty?: boolean;
  /** The form, shown while the row is open. */
  children?: ReactNode;
}

/**
 * One stored value with the button that opens its form. The focus returns to the button when the form closes.
 * @param id Row in the page state.
 * @param rows State of the page.
 * @param label Name of the value.
 * @param value Stored value.
 * @param isEditable Whether there is a form.
 * @param isEmpty Whether there is no value yet.
 * @param children The form.
 * @returns The row.
 */
export const AccountRow = ({
  id,
  rows,
  label,
  value,
  isEditable = true,
  isEmpty = false,
  children,
}: AccountRowProps): ReactElement => {
  const { t } = useTranslation();
  const formId = useId();
  const rowRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const isOpen = isEditable && rows.openRow === id;
  const action = isEmpty ? "add" : "change";

  useEffect(() => {
    if (wasOpen.current && !isOpen) {
      const focused = document.activeElement;

      // Another row that was opened instead keeps the focus.
      if (
        !focused ||
        focused === document.body ||
        rowRef.current?.contains(focused)
      ) {
        triggerRef.current?.focus();
      }
    }

    wasOpen.current = isOpen;
  }, [isOpen]);

  return (
    <Box className="account-row" ref={rowRef}>
      {/* Stays in the page, so that a new message is announced. */}
      <div role="status">
        {rows.done?.row === id && (
          <p className="account-done">{rows.done.text}</p>
        )}
      </div>

      <Box className="account-row-line">
        <dl>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </dl>

        {isEditable && (
          <Button
            ref={triggerRef}
            className="account-button account-action"
            color="inherit"
            // The open form has its own buttons.
            sx={{ visibility: isOpen ? "hidden" : "visible" }}
            disabled={rows.busyRow !== null && rows.busyRow !== id}
            aria-label={t(`account.action.${action}_item`, { item: label })}
            aria-expanded={isOpen}
            aria-controls={isOpen ? formId : undefined}
            onClick={() => rows.open(id)}
          >
            {t(`account.action.${action}`)}
          </Button>
        )}
      </Box>

      {isOpen && (
        <Box className="account-edit" id={formId}>
          {children}
        </Box>
      )}
    </Box>
  );
};
