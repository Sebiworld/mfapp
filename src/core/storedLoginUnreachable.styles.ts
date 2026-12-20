import { SystemStyleObject } from "@mui/system";
import { Theme } from "@mui/material";

export const storedLoginUnreachableStyles: SystemStyleObject<Theme> = {
  minHeight: "100dvh",
  boxSizing: "border-box",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "16px",
  padding: "32px 16px",
  textAlign: "center",

  "& > p": {
    maxWidth: "480px",
  },

  // Confirms the press at once; the answer may take a moment.
  "& .MuiButton-root": {
    transition: "transform 160ms cubic-bezier(0.23, 1, 0.32, 1)",
  },
  "& .MuiButton-root:active": {
    transform: "scale(0.97)",
  },
};
