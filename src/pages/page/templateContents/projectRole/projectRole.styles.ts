import { SxProps, Theme } from "@mui/material";
import { SystemStyleObject } from "@mui/system";
import {
  GROUP_IMAGE_MAX_HEIGHT,
  GROUP_IMAGE_MAX_WIDTH,
} from "./functions/groupImageSize";

const PORTRAIT_WIDTH = 160;
// Inset of the list edge from the content column: rows, headings and tabs of the role page start here.
const CONTENT_EDGE_INSET = 16;
const CONTENT_EDGE_INSET_MD = 48;
// Team teasers: space between two teams.
const TEASER_GAP = 48;
// Width of the sidebar border that reaches into the content column.
const SIDEBAR_BORDER_OVERLAP = 2;
// Horizontal space on each side of the portraits inside a cast column.
const CAST_COLUMN_INSET = 10;
// Space left of the first portrait of a cast column: its inset and the divider.
const CAST_COLUMN_LEFT_OFFSET = CAST_COLUMN_INSET + 1;
const CAST_COLUMN_WIDTH = PORTRAIT_WIDTH + 2 * CAST_COLUMN_INSET;
// Height of the jump bar; a touch target is 44px, the rest is room above and below.
const JUMPBAR_HEIGHT = 60;
// Space between the bar and the top edge of a section the bar jumped to.
const JUMPBAR_ANCHOR_GAP = 12;
// Gap between the blocks below a section.
const SUBROLE_BLOCK_GAP = 40;
// `scroll-padding-top` of the page (`globalContentStyles`).
const PAGE_SCROLL_PADDING = 72;
// Width of the role name column of a list row and of the gap to the cast columns.
const LIST_NAME_WIDTH = 160;
const LIST_COLUMN_GAP = 24;
// Width of one cast column of the table view of the list.
const LIST_CAST_WIDTH = 200;

/**
 * Left-aligns title, description and actions of a subrole on the list edge: the left edge of the rows of the list
 * view, which is also where the tabs of the jump bar start.
 * @param theme App theme.
 * @returns Styles for the subrole element.
 */
const leftAlignedSubroleHeader = (theme: Theme): SystemStyleObject<Theme> => {
  const padding = {
    paddingLeft: `${CONTENT_EDGE_INSET}px`,
    paddingRight: `${CONTENT_EDGE_INSET}px`,

    [theme.breakpoints.up("md")]: {
      paddingLeft: `${CONTENT_EDGE_INSET_MD}px`,
      paddingRight: `${CONTENT_EDGE_INSET_MD}px`,
    },
  };

  return {
    alignItems: "stretch",

    ".subrole-title, .subrole-description": {
      alignItems: "flex-start",
      textAlign: "left",
      ...padding,
    },

    // Content blocks centre paragraphs in a 38em measure; here they start at the left edge with the title.
    ".subrole-description > *": {
      alignSelf: "flex-start",
    },

    ".subrole-actions": {
      justifyContent: "flex-start",
      ...padding,
    },
  };
};

/**
 * Rule between two rows of the list view.
 * @param theme App theme.
 * @returns Styles that draw the rule above a row.
 */
const rowRule = (theme: Theme): SystemStyleObject<Theme> => ({
  borderTopWidth: "1px",
  borderTopStyle: "solid",
  borderTopColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.12)`,
});

/**
 * Frame shared by the jump bar and the toolbar: a bar of fixed height that stays below the app header, with a
 * translucent background (blurred where possible) and a rule on its lower edge while it sticks.
 * @param theme App theme.
 * @param wideExtra Further styles from the `md` breakpoint on.
 * @returns Styles for the sticky bar element.
 */
const stickyBar = (
  theme: Theme,
  wideExtra: SystemStyleObject<Theme> = {}
): SystemStyleObject<Theme> => ({
  position: "sticky",
  top: "var(--header-height, 64px)",
  zIndex: 2,
  boxSizing: "border-box",
  height: `${JUMPBAR_HEIGHT}px`,
  display: "flex",
  paddingLeft: `${CONTENT_EDGE_INSET}px`,
  paddingRight: `${CONTENT_EDGE_INSET}px`,
  // Colours come from the CSS variables so they follow the selected colour scheme.
  color: theme.vars.palette.text.primary,
  backgroundColor: `rgba(${theme.vars.palette.background.defaultChannel} / 0.96)`,

  // The rule under the bar shows only while it sticks. It lies below the entries, so the marker of the current
  // one covers it.
  "&.stuck::after": {
    content: '""',
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "1px",
    backgroundColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.12)`,
  },

  // Where blur is available the bar can be more transparent, the blur keeps the entries readable.
  "@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))":
    {
      backgroundColor: `rgba(${theme.vars.palette.background.defaultChannel} / 0.8)`,
      backdropFilter: "blur(12px) saturate(1.4)",
      WebkitBackdropFilter: "blur(12px) saturate(1.4)",
    },

  [theme.breakpoints.up("md")]: {
    // The sidebar border reaches into the content column; the bar must not cover it, so its padding is shorter
    // by that width and the first entry still starts on the list edge.
    paddingLeft: `${CONTENT_EDGE_INSET_MD - SIDEBAR_BORDER_OVERLAP}px`,
    paddingRight: `${CONTENT_EDGE_INSET_MD}px`,
    marginLeft: `${SIDEBAR_BORDER_OVERLAP}px`,
    ...wideExtra,
  },
});

export const projectRoleStyles: SxProps<Theme> = (theme) => ({
  // Where the sticky cast header of a list stops under the fixed app header; below the jump bar or toolbar.
  "--role-sticky-top": "var(--header-height, 64px)",

  "&.has-jumpbar, &.has-toolbar": {
    "--role-sticky-top": `calc(var(--header-height, 64px) + ${JUMPBAR_HEIGHT}px)`,
  },

  // Choice of the season at rest: a row of buttons above the bar or toolbar that scrolls away with the page. The
  // shown season is filled with the project colour, the others have no fill and no border, like the inactive entries
  // of the cards/list switch.
  ".season-selection": {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "4px 8px",
    boxSizing: "border-box",
    paddingTop: "16px",
    paddingLeft: `${CONTENT_EDGE_INSET}px`,
    paddingRight: `${CONTENT_EDGE_INSET}px`,

    [theme.breakpoints.up("md")]: {
      paddingLeft: `${CONTENT_EDGE_INSET_MD}px`,
      paddingRight: `${CONTENT_EDGE_INSET_MD}px`,
    },

    ".season-option": {
      minHeight: "44px",
      maxWidth: "100%",
      paddingLeft: "12px",
      paddingRight: "12px",
      textAlign: "left",
      color: "inherit",
      backgroundColor: "transparent",
      border: "none",
      fontWeight: "normal",
      touchAction: "manipulation",
      WebkitTapHighlightColor: "transparent",

      // Hover is sticky on touch devices, so only a mouse tints by hover.
      "@media (hover: hover)": {
        "&:hover": {
          backgroundColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.08)`,
        },
      },

      "&.Mui-focusVisible, &:focus-visible": {
        outline: "2px solid currentColor",
        outlineOffset: "-2px",
      },

      "&.current": {
        fontWeight: "bold",
        color: theme.vars.palette.projectPrimary.contrastText,
        backgroundColor: theme.vars.palette.projectPrimary.main,

        "@media (hover: hover)": {
          "&:hover": {
            backgroundColor: theme.vars.palette.projectPrimary.main,
          },
        },
      },
    },
  },

  // Once the bar or toolbar sticks the row is above the viewport and the menu there is the choice; hidden, it is
  // neither focusable nor read, so only one choice can be operated at a time. It keeps its place in the layout.
  "&:has(.role-jumpbar.stuck, .role-toolbar.stuck) .season-selection": {
    visibility: "hidden",
  },

  // Pages without a jump bar: the cards/list switch (and, while it sticks, the season menu) in a bar like it. The
  // content follows directly below, so a scroll target can use the bar's place.
  ".role-toolbar": {
    ...stickyBar(theme),
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "8px",
  },

  // The switch fits beside the last season button: the toolbar moves up over the last line of the buttons, so the
  // switch ends that line at the right. At rest the bar is see-through and lets clicks reach the buttons; only the
  // switch takes them. Once it sticks, it is the bar again.
  "&.toggle-inline": {
    ".season-selection": {
      // The bottom padding is what the toolbar's own space above and below the switch (60px bar, 44px switch) needs.
      paddingBottom: "8px",
    },

    ".role-toolbar": {
      // Kept while it sticks, so the content does not move when it does.
      marginTop: `-${JUMPBAR_HEIGHT}px`,
    },

    ".role-toolbar:not(.stuck)": {
      backgroundColor: "transparent",
      backdropFilter: "none",
      WebkitBackdropFilter: "none",
      pointerEvents: "none",

      ".role-view-toggle": { pointerEvents: "auto" },
    },
  },

  // Stays below the fixed app header while the sections scroll by. Sections reserve the room of header and bar,
  // so a jump never lands under them. The bar joins the content below it without a gap.
  ".role-jumpbar": {
    alignItems: "stretch",
    gap: "8px",
    // Declared before the frame: its wide-screen rule must come after the plain `gap`.
    ...stickyBar(theme, { gap: "24px" }),

    ".jumpbar-nav": {
      position: "relative",
      zIndex: 1,
      flex: "1 1 auto",
      minWidth: 0,
      display: "flex",
      alignItems: "stretch",
      // The tabs are as wide as their text; the space between them replaces an inner padding.
      gap: "28px",
      overflowX: "auto",
      overscrollBehaviorX: "contain",
      scrollbarWidth: "none",
      "&::-webkit-scrollbar": { display: "none" },

      // Soft fade on the side where entries lie out of sight. Only the alpha of the mask counts, so it fits every
      // colour scheme.
      "&.fade-start": {
        maskImage:
          "linear-gradient(to right, transparent 0, #000 32px, #000 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0, #000 32px, #000 100%)",
      },

      "&.fade-end": {
        maskImage:
          "linear-gradient(to right, #000 0, #000 calc(100% - 32px), transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, #000 0, #000 calc(100% - 32px), transparent 100%)",
      },

      "&.fade-start.fade-end": {
        maskImage:
          "linear-gradient(to right, transparent 0, #000 32px, #000 calc(100% - 32px), transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0, #000 32px, #000 calc(100% - 32px), transparent 100%)",
      },
    },

    ".jumpbar-link": {
      position: "relative",
      flex: "0 0 auto",
      display: "inline-flex",
      alignItems: "center",
      boxSizing: "border-box",
      minHeight: "44px",
      padding: 0,
      whiteSpace: "nowrap",
      color: "inherit",
      textDecoration: "none",
      // The marker sits on the lower edge of the bar.
      borderBottom: "4px solid transparent",
      touchAction: "manipulation",
      WebkitTapHighlightColor: "transparent",
      opacity: 0.75,

      // Half the space to the neighbours belongs to the touch target, so the narrow tab is easy to hit.
      "&::before": {
        content: '""',
        position: "absolute",
        top: 0,
        bottom: 0,
        left: "-14px",
        right: "-14px",
      },

      "&.current": {
        opacity: 1,
        fontWeight: "bold",
        borderBottomColor: theme.vars.palette.projectPrimary.main,
      },

      "&:focus-visible": {
        outline: "2px solid currentColor",
        outlineOffset: "-2px",
        opacity: 1,
      },

      // Hover is sticky on touch devices, so only a mouse highlights by hover.
      "@media (hover: hover)": {
        "&:hover": { opacity: 1 },
      },
    },

    // Season menu and toggle share the bar with the entries and keep their own width.
    ".jumpbar-actions": {
      flex: "0 0 auto",
      alignSelf: "center",
      display: "flex",
      alignItems: "center",
      gap: "4px",
    },
  },

  // The first section directly under the bar needs no separating rule.
  ".role-jumpbar + .subroles-container > .role-section:first-child": {
    borderTop: "none",
  },

  // The page already keeps `scroll-padding-top` free (global content styles); the margin adds what the header
  // and the bar need on top of it.
  ".role-section": {
    scrollMarginTop: `calc(var(--header-height, 64px) + ${JUMPBAR_HEIGHT + JUMPBAR_ANCHOR_GAP - PAGE_SCROLL_PADDING}px)`,
  },

  ".role-view-toggle": {
    ".MuiToggleButton-root": {
      // Touch target of at least 44px; the label never wraps.
      minHeight: "44px",
      minWidth: "48px",
      paddingLeft: "12px",
      paddingRight: "12px",
      whiteSpace: "nowrap",
      touchAction: "manipulation",
      WebkitTapHighlightColor: "transparent",
      color: "inherit",
      border: "none",

      // The active entry is filled with the contrast colour of the theme and its matching text colour.
      "&.Mui-selected": {
        color: theme.vars.palette.contrast.contrastText,
        backgroundColor: theme.vars.palette.contrast.main,
        fontWeight: "bold",

        "&:hover": {
          backgroundColor: theme.vars.palette.contrast.main,
        },
      },

      // Narrow screens show the icon only, from `sm` on the label. The two media rules never overlap, so the
      // order of the generated rules does not matter.
      [theme.breakpoints.down("sm")]: {
        ".toggle-text": { display: "none" },
      },

      [theme.breakpoints.up("sm")]: {
        minWidth: "88px",
        paddingLeft: "16px",
        paddingRight: "16px",

        ".toggle-icon": { display: "none" },
      },
    },
  },

  // Opens the list of seasons. Quiet like the inactive entries of the cards/list switch: no fill, no border, the
  // text colour of the bar; only the arrow tells that it is a menu.
  ".season-menu": {
    flex: "0 1 auto",
    minWidth: 0,
    minHeight: "44px",
    // The label may shrink; the arrow stays.
    maxWidth: "148px",
    paddingLeft: "8px",
    paddingRight: "4px",
    fontWeight: "normal",
    whiteSpace: "nowrap",
    color: "inherit",
    touchAction: "manipulation",
    WebkitTapHighlightColor: "transparent",

    ".season-menu-label": {
      minWidth: 0,
      overflow: "hidden",
      textOverflow: "ellipsis",
    },

    ".MuiButton-endIcon": {
      flex: "0 0 auto",
      marginLeft: "2px",
      marginRight: 0,
    },

    ".season-menu-arrow": {
      transition: "transform 150ms ease-out",
      "@media (prefers-reduced-motion: reduce)": { transition: "none" },
    },

    "&[aria-expanded='true'] .season-menu-arrow": {
      transform: "rotate(180deg)",
    },

    [theme.breakpoints.up("sm")]: {
      maxWidth: "none",
      paddingLeft: "12px",
      paddingRight: "8px",
    },
  },

  ".project-role-list": {
    listStyle: "none",
    margin: 0,
    padding: 0,
    width: "100%",
    paddingLeft: "16px",
    paddingRight: "16px",

    [theme.breakpoints.up("md")]: {
      paddingLeft: "48px",
      paddingRight: "48px",
    },

    ".role-list-row": {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "flex-start",
      columnGap: `${LIST_COLUMN_GAP}px`,
      rowGap: "8px",
      padding: "10px 0",
    },

    // Rules lie between rows only: above every row but the first of a list, and above the first row of a list that
    // directly follows another one (lists merged into one). The last row of a list has no rule below it.
    ".role-list-row + .role-list-row": rowRule(theme),

    ".role-list-name": {
      flex: `0 0 ${LIST_NAME_WIDTH}px`,
      maxWidth: "100%",
      fontWeight: "bold",
      overflowWrap: "anywhere",
      hyphens: "auto",
    },

    ".role-list-name-link": {
      color: "inherit",
      textDecoration: "none",
      // Tap area of a full row height without making the row taller.
      display: "inline-block",
      paddingTop: "10px",
      paddingBottom: "10px",
      marginTop: "-10px",
      marginBottom: "-10px",
      "&:hover, &:focus-visible": { textDecoration: "underline" },
    },

    ".role-list-casts": {
      flex: "1 1 0",
      minWidth: "min(100%, 220px)",
      display: "flex",
      flexWrap: "wrap",
      alignItems: "flex-start",
      columnGap: "24px",
      rowGap: "12px",
    },

    ".role-list-cast": {
      display: "flex",
      flexDirection: "column",
      gap: "6px",
      flex: "0 1 200px",
      minWidth: 0,
    },

    ".role-list-cast-title": {
      fontSize: "12px",
      lineHeight: 1.2,
      opacity: 0.7,
    },

    ".role-list-person": {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      minWidth: 0,
    },

    ".role-list-avatar": {
      flex: "0 0 36px",
      width: "36px",
      height: "36px",
      borderRadius: "50%",
      overflow: "hidden",
      position: "relative",

      "& picture, & img, & figure": {
        display: "block",
        width: "100%",
        height: "100%",
        margin: 0,
        objectFit: "cover",
      },
      figcaption: { display: "none" },
    },

    ".role-list-person-name": {
      fontSize: "15px",
      lineHeight: 1.2,
      overflowWrap: "anywhere",
      hyphens: "auto",
    },

    ".role-list-person-role": {
      fontSize: "14px",
      lineHeight: 1.2,
      opacity: 0.7,
      marginLeft: "auto",
      textAlign: "right",
    },
  },

  // Table view of the list: the rows of one cast set share a header that sticks below the app header (and the jump
  // bar). Header and rows use the same column tracks, so the labels stand exactly over the portraits.
  ".role-cast-table": {
    display: "flex",
    flexDirection: "column",

    ".role-cast-header": {
      position: "sticky",
      top: "var(--role-sticky-top)",
      zIndex: 1,
      boxSizing: "border-box",
      paddingLeft: "16px",
      paddingRight: "16px",
      backgroundColor: `rgba(${theme.vars.palette.background.defaultChannel} / 0.96)`,

      "@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))":
        {
          backgroundColor: `rgba(${theme.vars.palette.background.defaultChannel} / 0.8)`,
          backdropFilter: "blur(12px) saturate(1.4)",
          WebkitBackdropFilter: "blur(12px) saturate(1.4)",
        },

      [theme.breakpoints.up("md")]: {
        paddingLeft: "48px",
        paddingRight: "48px",
      },
    },

    ".role-cast-header-inner": {
      display: "grid",
      gridTemplateColumns: `repeat(var(--role-cast-count), minmax(0, ${LIST_CAST_WIDTH}px))`,
      columnGap: `${LIST_COLUMN_GAP}px`,
      padding: "10px 0",
      borderBottomWidth: "1px",
      borderBottomStyle: "solid",
      borderBottomColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.12)`,
    },

    "&.has-name .role-cast-header-inner": {
      marginLeft: `${LIST_NAME_WIDTH + LIST_COLUMN_GAP}px`,
    },

    ".role-cast-header-title": {
      fontSize: "12px",
      lineHeight: 1.2,
      opacity: 0.7,
      overflowWrap: "anywhere",
      hyphens: "auto",
    },

    ".role-list-casts": {
      display: "grid",
      gridTemplateColumns: `repeat(var(--role-cast-count), minmax(0, ${LIST_CAST_WIDTH}px))`,
      columnGap: `${LIST_COLUMN_GAP}px`,
      alignItems: "start",
    },
  },

  ".casts-container": {
    // Fixed, left-packed columns one portrait wide, so the dividers line up across all roles; when the columns
    // do not fit, the container scrolls instead of the page. Further portraits of a cast stack below.
    display: "grid",
    gridAutoFlow: "column",
    gridAutoColumns: `${CAST_COLUMN_WIDTH}px`,
    justifyContent: "start",
    overflowX: "auto",
    overscrollBehaviorX: "contain",
    scrollSnapType: "x proximity",
    maxWidth: "100%",
    // The scroll box clips everything outside it; this room keeps the portrait card shadows visible.
    paddingTop: "4px",
    paddingBottom: "8px",
    // The first portrait starts on the list edge: the inset of the column and the width of its divider are taken
    // off the left padding, the columns themselves keep their pitch.
    paddingLeft: `${CONTENT_EDGE_INSET - CAST_COLUMN_LEFT_OFFSET}px`,
    paddingRight: `${CONTENT_EDGE_INSET}px`,
    // Snapping keeps the side padding visible instead of scrolling it away on load.
    scrollPaddingLeft: `${CONTENT_EDGE_INSET - CAST_COLUMN_LEFT_OFFSET}px`,

    [theme.breakpoints.up("md")]: {
      paddingLeft: `${CONTENT_EDGE_INSET_MD - CAST_COLUMN_LEFT_OFFSET}px`,
      paddingRight: `${CONTENT_EDGE_INSET_MD}px`,
      scrollPaddingLeft: `${CONTENT_EDGE_INSET_MD - CAST_COLUMN_LEFT_OFFSET}px`,
    },

    ".project-role-portraits": {
      width: "100%",
    },

    ".portraits-container": {
      paddingLeft: 0,
      paddingRight: 0,
    },

    ".cast": {
      minWidth: 0,
      scrollSnapAlign: "start",

      // Every column reserves the divider width, so portraits are equally wide in all columns.
      borderLeft: "1px solid transparent",

      "&:not(:first-of-type)": {
        borderLeftColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.12)`,
      },

      ".cast-title": {
        textAlign: "left",
        fontWeight: "bold",
        overflowWrap: "break-word",
        hyphens: "auto",
        paddingLeft: `${CAST_COLUMN_INSET}px`,
        paddingRight: `${CAST_COLUMN_INSET}px`,
      },

      ".portraits-container": {
        paddingLeft: `${CAST_COLUMN_INSET}px`,
        paddingRight: `${CAST_COLUMN_INSET}px`,
      },
    },
  },

  ".subroles-container": {
    display: "flex",
    flexDirection: "column",
    gap: "56px",
  },

  ".subrole-blocks": {
    display: "flex",
    flexDirection: "column",
    gap: `${SUBROLE_BLOCK_GAP}px`,
    marginTop: "16px",
  },

  // Rows merged at section level start where a section would.
  ".subroles-container > .subrole-blocks.list-rows": {
    marginTop: 0,
  },

  ".project-role-list + .project-role-list > .role-list-row:first-of-type":
    rowRule(theme),

  // In the list every role is its own list; the rows follow each other like the rows of one list.
  ".subrole-blocks > .project-role-list + .project-role-list": {
    marginTop: `-${SUBROLE_BLOCK_GAP}px`,
  },

  ".project-subrole": {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "16px",

    ".subrole-title": {
      textAlign: "center",
      paddingLeft: "16px",
      paddingRight: "16px",
      overflowWrap: "break-word",
    },

    // Title of a group: the title and the symbol behind it are one link.
    ".subrole-title-link": {
      color: "inherit",
      textDecoration: "none",
      borderRadius: "2px",

      "&:focus-visible": {
        outline: "2px solid currentColor",
        outlineOffset: "4px",
      },

      // Hover is sticky on touch devices, so only a mouse underlines by hover.
      "@media (hover: hover)": {
        "&:hover": { textDecoration: "underline" },
        "&:hover .subrole-link-icon": { opacity: 1 },
      },
    },

    ".subrole-link-icon": {
      fontSize: "0.7em",
      marginLeft: "0.35em",
      verticalAlign: "0.04em",
      opacity: 0.6,
    },

    ".subrole-description": {
      position: "relative",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center",
      paddingLeft: "16px",
      paddingRight: "16px",
    },

    // A description reads as a subline of the title, so it sits close to it and the actions follow closely.
    ".subrole-title + .subrole-description": {
      marginTop: "-12px",
    },

    ".subrole-description + .subrole-actions": {
      marginTop: "-8px",
    },

    ".subrole-actions": {
      display: "flex",
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap",
    },

    ".project-role-portraits": {
      width: "100%",
    },

    // Sections of the first level are separated by a rule; the heading sits right below it.
    "&.role-section": {
      borderTop: `2px solid rgba(${theme.vars.palette.text.primaryChannel} / 0.12)`,
      paddingTop: "24px",
    },

    // Nested blocks have a smaller heading and no rule.
    "&.depth-2 .subrole-title, &.depth-3 .subrole-title": {
      marginBottom: "-4px",
    },

    // Groups that list portraits, cast columns or blocks read from the left edge of the list, so headings, texts
    // and buttons start on the same line as the rows of the list view and the tabs of the jump bar.
    "&.kind-portrait_grid, &.kind-cast_columns, &.kind-role_blocks":
      leftAlignedSubroleHeader(theme),
  },

  // Teasers that follow each other stand one below the other under a single rule, from the same left edge as the
  // headings of the other roles. Group images differ a lot in shape, so each team gets its own line.
  ".teaser-group": {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: `${TEASER_GAP}px`,
    paddingLeft: `${CONTENT_EDGE_INSET}px`,
    paddingRight: `${CONTENT_EDGE_INSET}px`,

    [theme.breakpoints.up("md")]: {
      paddingLeft: `${CONTENT_EDGE_INSET_MD}px`,
      paddingRight: `${CONTENT_EDGE_INSET_MD}px`,
    },

    borderTop: `2px solid rgba(${theme.vars.palette.text.primaryChannel} / 0.12)`,
    paddingTop: "24px",

    ".project-subrole.kind-teaser": {
      alignItems: "flex-start",

      ".subrole-title, .subrole-description, .group-image": {
        textAlign: "left",
        paddingLeft: 0,
        paddingRight: 0,
        alignItems: "flex-start",
      },

      // Team titles are smaller than section headings.
      ".subrole-title": {
        fontSize: "1.5rem",
        overflowWrap: "anywhere",
        hyphens: "auto",
      },

      ".subrole-actions": {
        justifyContent: "flex-start",
        paddingLeft: 0,
        paddingRight: 0,
      },
    },

    ".project-subrole.role-section": {
      borderTop: "none",
      paddingTop: 0,
    },
  },

  // Only the first level is separated by a rule; teasers inside a block just follow it.
  ".subrole-blocks .teaser-group": {
    borderTop: "none",
    paddingTop: 0,
  },

  // The image keeps its shape and is capped in both directions, so tall or round cut-outs do not fill the page and wide
  // group photos do not run across it; smaller images stay as they are.
  ".group-image": {
    position: "relative",
    width: "auto",
    maxWidth: `min(100%, ${GROUP_IMAGE_MAX_WIDTH}px)`,

    "&>*": {
      position: "relative",
      objectFit: "contain",
      width: "100%",
    },

    img: {
      width: "auto",
      height: "auto",
      maxWidth: "100%",
      maxHeight: `${GROUP_IMAGE_MAX_HEIGHT}px`,
    },

    figcaption: {
      display: "none",
    },

    // With known dimensions the box has its final size up front; the picture fills it.
    "&.has-size": {
      "figure, picture, img": {
        display: "block",
        width: "100%",
        height: "100%",
        maxHeight: "none",
        margin: 0,
        objectFit: "contain",
      },
    },
  },

  ".portraits-container": {
    gap: "16px",
    paddingTop: "16px",
    width: "100%",
    paddingLeft: `${CONTENT_EDGE_INSET}px`,
    paddingRight: `${CONTENT_EDGE_INSET}px`,
    [theme.breakpoints.up("md")]: {
      paddingLeft: `${CONTENT_EDGE_INSET_MD}px`,
      paddingRight: `${CONTENT_EDGE_INSET_MD}px`,
    },
    // display: "grid",
    // gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
    display: "flex",
    flexWrap: "wrap",
  },

  ".project-role-portrait": {
    display: "flex",
    position: "relative",
    maxWidth: `${PORTRAIT_WIDTH}px`,
    flex: `1 1 ${PORTRAIT_WIDTH}px`,

    ".MuiCardContent-root": {
      display: "flex",
      flexDirection: "column",
      gap: "8px",
    },

    // The body fills the whole card, so the image always spans the card width whatever the text below it needs.
    ".portrait-body": {
      display: "flex",
      flexDirection: "column",
      flex: "1 1 100%",
      minWidth: 0,
      width: "100%",

      "&>.MuiCardContent-root": {
        flex: "1 1 auto",
      },
    },

    ".portrait-title": {
      textAlign: "center",
      fontSize: "15px",
      lineHeight: "1.2",
      // Names without a separation point (long street-like surnames) wrap inside the card.
      overflowWrap: "anywhere",
    },

    ".portrait-role": {
      textAlign: "center",
      fontSize: "14px",
      lineHeight: "1.2",
    },
  },
});
