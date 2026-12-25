import { ReactElement, ReactNode, useId } from "react";
import {
  Dialog,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";
import { accountDialogStyles } from "./accountPage.styles";

export interface AccountDialogProps {
  open: boolean;
  /** While a request runs the dialog cannot be left. */
  isBusy: boolean;
  onClose: () => void;
  title: string;
  text: string;
  /** Fields and buttons. */
  children: ReactNode;
}

/**
 * Question before something that signs out or deletes.
 * @param props State, texts and content of the dialog.
 * @returns The dialog.
 */
export const AccountDialog = ({
  open,
  isBusy,
  onClose,
  title,
  text,
  children,
}: AccountDialogProps): ReactElement => {
  const titleId = useId();
  const textId = useId();

  return (
    <Dialog
      open={open}
      onClose={() => !isBusy && onClose()}
      aria-labelledby={titleId}
      aria-describedby={textId}
      sx={accountDialogStyles}
    >
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText id={textId}>{text}</DialogContentText>
        {children}
      </DialogContent>
    </Dialog>
  );
};
