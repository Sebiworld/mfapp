import { StateCreator } from "zustand";
import { GlobalStore } from "../global.store";
import { UserDto } from "@models/user-dto.model";

export interface AuthSlice {
  refreshToken?: string;
  accessToken?: string;

  user?: UserDto;
}

export const createAuthSlice: StateCreator<
  GlobalStore,
  [],
  [],
  AuthSlice
> = () => ({
  refreshToken: undefined,
  accessToken: undefined,

  user: undefined,
});
