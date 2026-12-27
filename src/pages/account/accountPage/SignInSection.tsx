import { ReactElement } from "react";
import { Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { UserDto } from "@models/user-dto.model";
import { AccountGroup } from "./AccountGroup";
import { AccountRow } from "./AccountRow";
import { AccountRows, rowFormCallbacks } from "./accountRows";
import { EmailForm } from "./EmailForm";
import { PasswordSection } from "./PasswordSection";

export interface SignInSectionProps {
  user: UserDto;
  rows: AccountRows;
}

/**
 * E-mail address and password. Accounts with admin access change both in the admin.
 * @param user Signed-in account.
 * @param rows State of the rows.
 * @returns The group.
 */
export const SignInSection = ({
  user,
  rows,
}: SignInSectionProps): ReactElement => {
  const { t } = useTranslation();
  const isManagedInAdmin = !!user.account_managed_in_admin;

  return (
    <AccountGroup title={t("account.overview.sign_in")}>
      <AccountRow
        id="email"
        rows={rows}
        label={t("account.field.email_address")}
        value={user.email}
        isEditable={!isManagedInAdmin}
      >
        <EmailForm {...rowFormCallbacks(rows, "email")} />
      </AccountRow>

      <AccountRow
        id="password"
        rows={rows}
        label={t("account.field.password")}
        value={
          <>
            <span aria-hidden="true">••••••••••</span>
            <span className="visually-hidden">
              {t("account.overview.hidden_password")}
            </span>
          </>
        }
        isEditable={!isManagedInAdmin}
      >
        <PasswordSection
          username={user.name}
          {...rowFormCallbacks(rows, "password")}
        />
      </AccountRow>

      {isManagedInAdmin && (
        <Typography className="account-note">
          {t("account.overview.managed_in_admin")}
        </Typography>
      )}
    </AccountGroup>
  );
};
