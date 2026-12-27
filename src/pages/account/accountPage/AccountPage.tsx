import { ReactElement, useState } from "react";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router";
import { useGlobalStore } from "@src/store/global.store";
import { selectCurrentUser } from "@src/store/auth/auth.selectors";
import { AccountPageMeta } from "../shared/AccountPageShell";
import { AccountHead } from "./AccountHead";
import { accountOverviewStyles } from "./accountPage.styles";
import { DeleteSection } from "./DeleteSection";
import { ProfileSection } from "./ProfileSection";
import { SessionsSection } from "./SessionsSection";
import { SignInSection } from "./SignInSection";
import { useAccountRows } from "./useAccountRows";

/**
 * The signed-in visitor's own account: what is stored, with one form at a time to change it, then signing out
 * everywhere and deletion. Accounts with admin access cannot delete themselves here.
 * @returns The page; a guest goes to the login and comes back afterwards.
 */
export const AccountPage = (): ReactElement => {
  const { t } = useTranslation();
  const user = useGlobalStore(selectCurrentUser);
  const rows = useAccountRows();
  // Set while signing out on purpose, so the emptied account does not send the visitor to the login.
  const [leavingTo, setLeavingTo] = useState<string | null>(null);

  if (!user?.isLoggedIn) {
    return leavingTo ? (
      <Navigate to={leavingTo} replace />
    ) : (
      <Navigate to="/anmelden" replace state={{ from: "/konto" }} />
    );
  }

  return (
    <Box component="main" sx={accountOverviewStyles}>
      <AccountPageMeta title={t("account.overview.title")} />

      <AccountHead user={user} />
      <ProfileSection user={user} rows={rows} />
      <SignInSection user={user} rows={rows} />

      <Box className="account-end">
        <SessionsSection onLeaving={setLeavingTo} />
        {!user.account_managed_in_admin && (
          <DeleteSection onLeaving={setLeavingTo} />
        )}
      </Box>
    </Box>
  );
};
