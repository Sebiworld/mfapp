import axios from "axios";
import { ErrorResponseDto } from "@models/error-response-dto.model";

/** What the API answered to a failed request. */
export interface ApiError {
  /** HTTP status, missing when there was no answer. */
  status?: number;
  errorcode?: string;
  /** Error code per rejected field of an `invalid_parameters` answer. */
  fields: Record<string, string>;
}

/**
 * Reads status, error code and field errors of a failed request.
 * @param error Value caught around a request.
 * @returns The parts of the answer; all empty when the request got none.
 */
export const getApiError = (error: unknown): ApiError => {
  if (!axios.isAxiosError<ErrorResponseDto>(error)) {
    return { fields: {} };
  }

  return {
    status: error.response?.status,
    errorcode: error.response?.data?.errorcode,
    fields: error.response?.data?.fields ?? {},
  };
};

/**
 * Tells whether the API refused a request because too many arrived in a short time.
 * @param apiError Parts of the answer.
 * @returns `true` for a throttled request.
 */
export const isThrottled = (apiError: ApiError): boolean =>
  apiError.status === 429 || apiError.errorcode === "too_many_requests";
