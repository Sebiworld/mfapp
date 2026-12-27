import axios from "axios";
import { getApiError } from "./getApiError";

/**
 * Logs a failed request by status and error codes only: the error object of a request carries its headers and body.
 * @param message What failed.
 * @param error Value caught around the request.
 */
export const logRequestError = (message: string, error: unknown): void => {
  const { status, errorcode } = getApiError(error);
  let code: string | undefined;

  if (axios.isAxiosError(error)) {
    code = error.code;
  } else if (error instanceof Error) {
    code = error.name;
  }

  console.error(message, { status, errorcode, code });
};
