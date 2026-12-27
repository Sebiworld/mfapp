import {
  FormEventHandler,
  KeyboardEvent,
  ReactElement,
  ReactNode,
  useEffect,
  useRef,
} from "react";
import { Alert, Box, Button, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { RowFormCallbacks } from "./accountRows";

/** The first thing to type into, past the hidden user name for password managers. */
const FIRST_FIELD = 'input:not([tabindex="-1"]):not([type="hidden"])';

export interface RowFormProps extends Pick<
  RowFormCallbacks,
  "onCancel" | "onBusyChange"
> {
  intro?: string;
  submitLabel: string;
  isSubmitting: boolean;
  /** Failure that concerns the whole form. */
  error?: string;
  onSubmit: FormEventHandler;
  children: ReactNode;
}

/**
 * Form of a row: focuses its first field, and closes with its button or Escape.
 * @param props Texts, state and handlers of the form, and its fields.
 * @returns The form.
 */
export const RowForm = ({
  intro,
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  onCancel,
  onBusyChange,
  children,
}: RowFormProps): ReactElement => {
  const { t } = useTranslation();
  const formRef = useRef<HTMLFormElement>(null);
  const reportBusy = useRef(onBusyChange);

  // A new function on every render of the row; only a change of the state is reported.
  useEffect(() => {
    reportBusy.current = onBusyChange;
  });

  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>(FIRST_FIELD)?.focus();
  }, []);

  useEffect(() => {
    reportBusy.current(isSubmitting);

    return () => reportBusy.current(false);
  }, [isSubmitting]);

  const cancelOnEscape = (event: KeyboardEvent<HTMLFormElement>): void => {
    // Events of the date picker's popup arrive here too; Escape there only closes the popup.
    if (
      event.key === "Escape" &&
      !event.defaultPrevented &&
      !isSubmitting &&
      event.currentTarget.contains(event.target as Node)
    ) {
      event.preventDefault();
      onCancel();
    }
  };

  return (
    <Box
      component="form"
      ref={formRef}
      noValidate
      onSubmit={onSubmit}
      onKeyDown={cancelOnEscape}
    >
      {intro && <Typography>{intro}</Typography>}

      {children}

      {error && <Alert severity="error">{error}</Alert>}

      <Box className="account-edit-actions">
        <Button
          className="account-button"
          type="submit"
          variant="contained"
          color="primary"
          loading={isSubmitting}
        >
          {submitLabel}
        </Button>
        <Button
          className="account-button"
          color="inherit"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          {t("account.action.cancel")}
        </Button>
      </Box>
    </Box>
  );
};
