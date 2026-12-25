import { UserDto } from "@models/user-dto.model";
import { Box, Button, Typography } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { authCardStyles } from "./authCard.styles";
import { useAuthApi } from "@api/hooks/useAuthApi";
import { pickGreeting } from "./pickGreeting";

export interface ProfileCardProps {
  user: UserDto;
  setSidemenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

/**
 * Greeting of the signed-in account with the way to its page and the logout.
 * @param user Signed-in account.
 * @param setSidemenuOpen Closes the side menu after an action.
 * @returns The greeting with its actions.
 */
export const ProfileCard = ({
  user,
  setSidemenuOpen,
}: ProfileCardProps): React.ReactElement => {
  const { t } = useTranslation();
  const { logout } = useAuthApi();

  const name = user.first_name || user.name;
  // Chosen once, so it does not change while the menu is open.
  const [greeting] = useState(() => pickGreeting(new Date().getHours()));

  return (
    <Box className="profile-card" sx={authCardStyles}>
      <Typography className="greeting" component="p">
        {greeting} <span className="username">{name}!</span>
      </Typography>

      <Box className="actions">
        <Button
          className="account-link"
          color="inherit"
          component={RouterLink}
          to="/konto"
          onClick={() => setSidemenuOpen(false)}
        >
          {t("sidemenu.my_account")}
        </Button>
        <Button
          className="logout"
          color="inherit"
          onClick={() => {
            logout();
            setSidemenuOpen(false);
          }}
        >
          {t("auth.logout")}
        </Button>
      </Box>
    </Box>
  );
};
