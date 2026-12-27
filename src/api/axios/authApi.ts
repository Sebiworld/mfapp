import { AxiosResponse } from "axios";
import { axiosInstance } from "./axios";
import { UserDto } from "@models/user-dto.model";

/**
 * Longest wait for an answer to a token renewal. Other tabs wait for a running renewal (see `renewalLock.ts`, at most
 * 30 s), so a hanging request must end well before that; a renewal usually answers within a second, and 10 s also
 * leaves a slow mobile connection room. A timeout counts as no answer and keeps the login.
 */
export const RENEWAL_TIMEOUT_MS = 10_000;

export interface AuthLoginResponse {
  refresh_token: string;
  username: string;
}

export interface AuthAccessResponse {
  access_token: string;
  refresh_token: string;
}

export interface AuthLogoutResponse {
  success: boolean;
}

export const authApi = {
  getCurrentUser: (params?: {
    [key: string]: unknown;
  }): Promise<AxiosResponse<UserDto | undefined>> =>
    axiosInstance({
      method: "GET",
      url: `/auth`,
      params,
      transformResponse: (response): UserDto | undefined => {
        if (!response) {
          return;
        }

        try {
          const json = JSON.parse(response);
          return json as UserDto;
        } catch {
          // No parse error in the console: its message quotes the answer, which can hold tokens.
          throw new Error("Could not parse response");
        }
      },
    }),

  /**
   * Signs in.
   * @param login E-mail address or user name.
   * @param password Password.
   * @param params Query parameters.
   * @returns The refresh token and the user name.
   */
  login: (
    login: string,
    password: string,
    params?: {
      [key: string]: unknown;
    }
  ): Promise<AxiosResponse<AuthLoginResponse | undefined>> =>
    axiosInstance({
      method: "POST",
      url: `/auth`,
      params,
      // Never repeated on its own: a lost answer would leave a token nobody holds, a wrong password count twice.
      "axios-retry": { retries: 0 },
      auth: {
        username: login,
        password,
      },
      transformResponse: (response): AuthLoginResponse | undefined => {
        if (!response) {
          return;
        }

        try {
          const json = JSON.parse(response);
          return json as AuthLoginResponse;
        } catch {
          // No parse error in the console: its message quotes the answer, which can hold tokens.
          throw new Error("Could not parse response");
        }
      },
    }),

  loginAccess: (
    refreshToken: string,
    params?: {
      [key: string]: unknown;
    }
  ): Promise<AxiosResponse<AuthAccessResponse | undefined>> =>
    axiosInstance({
      method: "POST",
      url: `/auth/access`,
      params,
      timeout: RENEWAL_TIMEOUT_MS,
      headers: {
        Authorization: `Bearer ${refreshToken}`,
      },
      transformResponse: (response): AuthAccessResponse | undefined => {
        if (!response) {
          return;
        }

        try {
          const json = JSON.parse(response);
          return json as AuthAccessResponse;
        } catch {
          // No parse error in the console: its message quotes the answer, which can hold tokens.
          throw new Error("Could not parse response");
        }
      },
    }),

  logout: (params?: {
    [key: string]: unknown;
  }): Promise<AxiosResponse<AuthAccessResponse | undefined>> =>
    axiosInstance({
      method: "DELETE",
      url: `/auth`,
      params,
      transformResponse: (response): AuthAccessResponse | undefined => {
        if (!response) {
          return;
        }

        try {
          const json = JSON.parse(response);
          return json as AuthAccessResponse;
        } catch {
          // No parse error in the console: its message quotes the answer, which can hold tokens.
          throw new Error("Could not parse response");
        }
      },
    }),
};
