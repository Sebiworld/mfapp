import { ReactElement } from "react";
import { Avatar, Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { UserDto } from "@models/user-dto.model";

export interface AccountHeadProps {
  user: UserDto;
}

/**
 * Who is signed in: initial, full name and address.
 * @param user Signed-in account.
 * @returns The head of the page.
 */
export const AccountHead = ({ user }: AccountHeadProps): ReactElement => {
  const { t } = useTranslation();
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ");
  const initial = (name || user.email || "").charAt(0).toUpperCase();

  return (
    <Box className="account-head">
      <Avatar aria-hidden="true">{initial}</Avatar>
      <Box className="account-head-text">
        <Typography variant="h4" component="h1">
          {name || t("account.overview.title")}
        </Typography>
        <Typography>{user.email}</Typography>
      </Box>
    </Box>
  );
};
