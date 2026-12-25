import { ReactElement, ReactNode } from "react";
import { Box, FormLabel, TextField, TextFieldProps } from "@mui/material";
import { Control, Controller, FieldPath, FieldValues } from "react-hook-form";
import { accountFieldStyles } from "./accountControls.styles";

export type FormTextFieldProps<T extends FieldValues> = Omit<
  TextFieldProps,
  "name" | "value" | "error" | "label"
> & {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  /** Link at the right end of the label row; reached with the keyboard after the field. */
  labelAction?: ReactNode;
};

/**
 * Text field bound to a form, with its label above and its error message below it.
 * @param control Form the field belongs to.
 * @param name Field name, also used for the element id.
 * @param label Text above the field.
 * @param labelAction Link beside the label.
 * @param helperText Hint shown while the field has no error.
 * @returns The field.
 */
export const FormTextField = <T extends FieldValues>({
  control,
  name,
  label,
  labelAction,
  helperText,
  ...props
}: FormTextFieldProps<T>): ReactElement => {
  const id = props.id ?? `account-${name}`;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { ref, ...field }, fieldState: { error } }) => (
        <Box className="account-field" sx={accountFieldStyles}>
          <FormLabel htmlFor={id} error={!!error}>
            {label}
          </FormLabel>
          <TextField
            {...props}
            {...field}
            id={id}
            inputRef={ref}
            fullWidth
            required={props.required ?? true}
            error={!!error}
            helperText={error?.message ?? helperText}
          />
          {labelAction && (
            <Box className="account-field-action">{labelAction}</Box>
          )}
        </Box>
      )}
    />
  );
};
