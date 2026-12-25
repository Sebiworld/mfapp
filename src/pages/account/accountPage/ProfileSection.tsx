import { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { UserDto } from "@models/user-dto.model";
import { AccountGroup } from "./AccountGroup";
import { AccountRow } from "./AccountRow";
import { AccountRows, rowFormCallbacks } from "./accountRows";
import { BirthdateForm } from "./BirthdateForm";
import { toPickerDate } from "./birthdate";
import { NameForm } from "./NameForm";

export interface ProfileSectionProps {
  user: UserDto;
  rows: AccountRows;
}

/**
 * Name and birthday of the account.
 * @param user Signed-in account.
 * @param rows State of the rows.
 * @returns The group.
 */
export const ProfileSection = ({
  user,
  rows,
}: ProfileSectionProps): ReactElement => {
  const { t } = useTranslation();
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ");
  const birthdate = toPickerDate(user.birthdate);

  return (
    <AccountGroup title={t("account.overview.about")}>
      <AccountRow
        id="name"
        rows={rows}
        label={t("account.field.name")}
        value={name || t("account.overview.not_given")}
      >
        <NameForm user={user} {...rowFormCallbacks(rows, "name")} />
      </AccountRow>

      <AccountRow
        id="birthdate"
        rows={rows}
        label={t("account.field.birthdate")}
        value={
          birthdate?.format("DD.MM.YYYY") ?? t("account.overview.not_given")
        }
        isEmpty={!birthdate}
      >
        <BirthdateForm user={user} {...rowFormCallbacks(rows, "birthdate")} />
      </AccountRow>
    </AccountGroup>
  );
};
