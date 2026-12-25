import { Components, Theme } from "@mui/material/styles";

export const MuiInputOverwrites: Components<Theme> = {
  MuiInputBase: {
    styleOverrides: {
      root: {
        paddingRight: "16px",

        "&>Input": {
          paddingLeft: "16px",
          paddingTop: "12px",
          paddingBottom: "12px",
        },
      },
    },
  },

  // The label of an empty field is centred for MUI's padding; single line inputs are lower here.
  MuiTextField: {
    styleOverrides: {
      root: {
        "&:has(> .MuiInputBase-root:not(.MuiInputBase-multiline, .MuiInputBase-sizeSmall) > input) > .MuiInputLabel-outlined:not(.MuiInputLabel-shrink)":
          {
            transform: "translate(14px, 12px) scale(1)",
          },
      },
    },
  },

  MuiOutlinedInput: {
    styleOverrides: {
      root: {
        paddingRight: "16px",
      },
    },
  },
};
