import { FormEvent, ReactElement, useState } from "react";
import { Alert, Box, Button } from "@mui/material";
import { zodResolver } from "@hookform/resolvers/zod";
import { SubmitHandler, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { useAccountApi } from "@api/hooks/useAccountApi";
import { PasswordField } from "../shared/PasswordField";
import { AccountDialog } from "./AccountDialog";
import { applyFailure } from "./applyFailure";

interface FormData {
  deletePassword: string;
}

export interface DeleteSectionProps {
  /** Tells the page where it goes once the account is gone; `null` when the account stays. */
  onLeaving: (path: string | null) => void;
}

/**
 * Deletes the account: one dialog asks for the password and confirms.
 * @param onLeaving Told before the session ends.
 * @returns The button with its dialog.
 */
export const DeleteSection = ({
  onLeaving,
}: DeleteSectionProps): ReactElement => {
  const { t } = useTranslation();
  const { deleteAccount } = useAccountApi();
  const [isOpen, setIsOpen] = useState(false);

  const {
    handleSubmit,
    control,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(
      z.object({
        deletePassword: z.string().min(1, t("account.field_error.required")),
      })
    ),
    defaultValues: { deletePassword: "" },
  });

  const close = (): void => {
    reset();
    setIsOpen(false);
  };

  const confirm: SubmitHandler<FormData> = async ({ deletePassword }) => {
    onLeaving("/");
    const result = await deleteAccount(deletePassword, "/");

    if (result.status !== "ok" && result.status !== "signed_out") {
      onLeaving(null);
      applyFailure(
        result,
        setError,
        { password: "deletePassword" },
        "deletePassword",
        t
      );
    }
  };

  return (
    <>
      <Button
        className="account-button account-action account-danger"
        color="inherit"
        onClick={() => setIsOpen(true)}
      >
        {t("account.delete.open")}
      </Button>

      <AccountDialog
        open={isOpen}
        isBusy={isSubmitting}
        onClose={close}
        title={t("account.delete.confirm_title")}
        text={t("account.delete.text")}
      >
        {/* Still a form for password managers, but neither Enter in the field nor a manager can submit it:
            deleting takes the button itself. */}
        <Box
          component="form"
          noValidate
          onSubmit={(event: FormEvent) => event.preventDefault()}
        >
          <PasswordField
            control={control}
            name="deletePassword"
            label={t("account.field.your_password")}
            autoComplete="current-password"
            autoFocus
          />

          {errors.root && <Alert severity="error">{errors.root.message}</Alert>}

          <Box className="account-dialog-actions">
            <Button
              className="account-button account-delete"
              variant="contained"
              color="error"
              loading={isSubmitting}
              onClick={(event) => {
                // The dialog stays clickable while it fades out.
                if (isOpen) {
                  void handleSubmit(confirm)(event);
                }
              }}
            >
              {t("account.delete.confirm")}
            </Button>
            <Button
              className="account-button"
              color="inherit"
              disabled={isSubmitting}
              onClick={close}
            >
              {t("account.action.cancel")}
            </Button>
          </Box>
        </Box>
      </AccountDialog>
    </>
  );
};
