import { ReactElement, useState } from "react";
import { IconButton, InputAdornment } from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import { FieldValues } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormTextField, FormTextFieldProps } from "./FormTextField";

/**
 * Password field with a button that shows the input and hides it again.
 * @param props Same as `FormTextField`, without the type.
 * @returns The field.
 */
export const PasswordField = <T extends FieldValues>(
  props: Omit<FormTextFieldProps<T>, "type" | "slotProps">
): ReactElement => {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);

  return (
    <FormTextField
      {...props}
      type={isVisible ? "text" : "password"}
      slotProps={{
        // A shown password must not be capitalised or corrected by the keyboard.
        htmlInput: {
          autoCapitalize: "none",
          autoCorrect: "off",
          spellCheck: false,
        },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                className="account-password-toggle"
                edge="end"
                aria-label={t(
                  isVisible
                    ? "account.password_toggle.hide"
                    : "account.password_toggle.show"
                )}
                // The field keeps the focus, so the keyboard of a phone stays open.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setIsVisible((visible) => !visible)}
              >
                {isVisible ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
};
