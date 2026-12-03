import { SxProps } from "@mui/material";

// Side padding of a list button (MUI default).
const LINK_PADDING = 16;

export const sidebarBoxGeneralStyles: SxProps = {
  "&>ul": {
    padding: "0 16px",

    "&>li": {
      paddingY: 0,
      paddingLeft: 0,
      minBlockSize: "28px",
      alignItems: "flex-start",

      // A linked entry starts like an unlinked one of the same level (or without a level): the button's side padding
      // reaches out of the item edge instead of pushing icon and text inwards, so only the link itself sets it apart.
      "&>a": {
        paddingTop: "0",
        paddingBottom: "0",
        marginLeft: `-${LINK_PADDING}px`,
      },

      ".MuiListItemIcon-root": {
        minWidth: "24px",
      },

      "&.level-1": {
        paddingLeft: "24px",
      },
    },

    "&.root-list": {
      "&>li": {
        "&>.MuiListItemIcon-root": {
          marginTop: "8px",
        },
      },
    },
  },
};
