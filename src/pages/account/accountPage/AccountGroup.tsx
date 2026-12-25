import { ReactElement, ReactNode, useId } from "react";
import { Box, Typography } from "@mui/material";

export interface AccountGroupProps {
  title: string;
  children: ReactNode;
}

/**
 * Rows of the account page that belong together, under their own heading.
 * @param title Heading, also the accessible name of the region.
 * @param children The rows.
 * @returns The group.
 */
export const AccountGroup = ({
  title,
  children,
}: AccountGroupProps): ReactElement => {
  const headingId = useId();

  return (
    <Box
      component="section"
      className="account-group"
      aria-labelledby={headingId}
    >
      <Typography component="h2" id={headingId}>
        {title}
      </Typography>
      {children}
    </Box>
  );
};
