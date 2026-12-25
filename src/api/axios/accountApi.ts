import { AxiosResponse } from "axios";
import { axiosInstance } from "./axios";
import { AuthLoginResponse, RENEWAL_TIMEOUT_MS } from "./authApi";
import { UserDto } from "@models/user-dto.model";

export interface AccountResponse {
  success: boolean;
}

export interface RegistrationParams {
  first_name: string;
  last_name: string;
  email: string;
  privacy_accepted: boolean;
  /** Honeypot: stays empty when a person fills the form. */
  website: string;
}

/** Only the fields that are sent are changed. */
export interface ProfileParams {
  first_name?: string;
  last_name?: string;
  /** Unix time in seconds; `null` removes the birthday. */
  birthdate?: number | null;
}

/**
 * For requests that revoke tokens. They run while no tab renews (see `tokenRenewal.ts`), so the automatic renewal
 * must leave them alone: it would wait for the turn the request itself holds. The timeout keeps that turn short.
 */
const HOLDS_RENEWAL_TURN = { _retry: true, timeout: RENEWAL_TIMEOUT_MS };

/**
 * Account requests are never repeated on their own: when only the answer got lost, the server has done the work, and
 * a repetition would be answered with "wrong password" or "invalid link", or would send a second mail.
 */
const NEVER_REPEATED = { "axios-retry": { retries: 0 } };

/**
 * Sends a POST request to an account route, once.
 * @param url Route below the API base.
 * @param data Request body.
 * @param options Further request options.
 * @returns The answer.
 */
const post = <T>(
  url: string,
  data: object,
  options?: typeof HOLDS_RENEWAL_TURN
): Promise<AxiosResponse<T>> =>
  axiosInstance({
    ...NEVER_REPEATED,
    ...options,
    method: "POST",
    url,
    data,
  });

export const accountApi = {
  /** Asks for an account; the answer is the same whether the address has one already. */
  register: (
    params: RegistrationParams
  ): Promise<AxiosResponse<AccountResponse>> =>
    post("/account/registration", params),

  /** Sends the confirmation mail of an open registration again. */
  resendRegistration: (params: {
    email: string;
  }): Promise<AxiosResponse<AccountResponse>> =>
    post("/account/registration/resend", params),

  /** Creates the account of a confirmed address; the answer signs in like a login. */
  confirmRegistration: (params: {
    token: string;
    password: string;
  }): Promise<AxiosResponse<AuthLoginResponse>> =>
    post("/account/registration/confirm", params),

  /** Sends a reset link; the answer is the same whether there is such an account. */
  requestPasswordReset: (params: {
    login: string;
  }): Promise<AxiosResponse<AccountResponse>> =>
    post("/account/password-forgot", params),

  /** Sets a new password with the token of the mail and signs out every device. */
  resetPassword: (params: {
    token: string;
    password: string;
  }): Promise<AxiosResponse<AccountResponse>> =>
    post("/account/password-reset", params, HOLDS_RENEWAL_TURN),

  /** Changes the own name and birthday; answers like `GET /auth`. */
  updateProfile: (params: ProfileParams): Promise<AxiosResponse<UserDto>> =>
    post("/account/profile", params),

  /** Sends a confirmation link to the new address; the answer is the same when the address is taken. */
  changeEmail: (params: {
    email: string;
    password: string;
  }): Promise<AxiosResponse<AccountResponse>> =>
    post("/account/email-change", params),

  /** Makes the new address valid with the token of the mail; needs no login. */
  confirmEmailChange: (params: {
    token: string;
  }): Promise<AxiosResponse<AccountResponse>> =>
    post("/account/email-change/confirm", params),

  /** Sets a new password and revokes every token; the answer carries a new refresh token for this device. */
  changePassword: (params: {
    current_password: string;
    password: string;
  }): Promise<AxiosResponse<AuthLoginResponse>> =>
    post("/account/password-change", params, HOLDS_RENEWAL_TURN),

  /** Revokes every token, this device's included. */
  logoutAll: (): Promise<AxiosResponse<AccountResponse>> =>
    post("/account/logout-all", {}, HOLDS_RENEWAL_TURN),

  /** Deletes the account for good. */
  deleteAccount: (params: {
    password: string;
  }): Promise<AxiosResponse<AccountResponse>> =>
    post("/account/delete", params, HOLDS_RENEWAL_TURN),
};
