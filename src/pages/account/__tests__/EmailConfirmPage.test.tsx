import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { MFApi } from "@api/axios/mfApi";
import { useGlobalStore } from "@src/store/global.store";
import { EmailConfirmPage } from "../emailConfirmPage/EmailConfirmPage";
import {
  answer,
  apiError,
  press,
  renderRoutes,
  storeGuest,
} from "./accountTestUtils";

vi.mock("@api/axios/mfApi", () => ({
  MFApi: { confirmEmailChange: vi.fn(), getCurrentUser: vi.fn() },
}));

vi.mock("@api/hooks/useReset", () => ({
  useReset: () => ({ reset: vi.fn(), reinitialize: vi.fn() }),
}));

const PATH = "/konto/email-bestaetigen";
const ROUTES = [{ path: PATH, element: <EmailConfirmPage /> }];
const SUCCESS = "Deine neue E-Mail-Adresse gilt ab jetzt";
const INVALID = "Link ungültig oder abgelaufen";
const USER = { id: "7", name: "anna", isLoggedIn: true, hash: "h1" };

describe("EmailConfirmPage", () => {
  beforeEach(() => {
    storeGuest();
    vi.mocked(MFApi.confirmEmailChange).mockReset();
    vi.mocked(MFApi.getCurrentUser).mockReset();
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(
      answer({ ...USER, email: "neu@example.org", hash: "h2" })
    );
  });

  /** Presses the button of the page. */
  const confirm = (): void => {
    press("Bestätigen");
  };

  // Mail scanners open links; opening alone must not change anything.
  it("sends nothing until the button is pressed", async () => {
    renderRoutes(ROUTES, `${PATH}?token=open-token`);

    expect(
      screen.getByRole("button", { name: "Bestätigen" })
    ).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(MFApi.confirmEmailChange).not.toHaveBeenCalled();
  });

  it("confirms for a guest and does not load a user", async () => {
    vi.mocked(MFApi.confirmEmailChange).mockResolvedValue(
      answer({ success: true })
    );
    renderRoutes(ROUTES, `${PATH}?token=guest-token`);

    confirm();

    expect(
      await screen.findByRole("heading", { name: SUCCESS })
    ).toBeInTheDocument();
    expect(MFApi.confirmEmailChange).toHaveBeenCalledTimes(1);
    expect(MFApi.confirmEmailChange).toHaveBeenCalledWith({
      token: "guest-token",
    });
    expect(MFApi.getCurrentUser).not.toHaveBeenCalled();
    expect(
      screen.getByRole("link", { name: "Zu meinem Konto" })
    ).toHaveAttribute("href", "/konto");
  });

  it("loads the signed-in account again", async () => {
    useGlobalStore.setState({
      user: USER,
      accessToken: "access-1",
      refreshToken: "refresh-1",
    });
    vi.mocked(MFApi.confirmEmailChange).mockResolvedValue(
      answer({ success: true })
    );
    renderRoutes(ROUTES, `${PATH}?token=member-token`);

    confirm();

    await screen.findByRole("heading", { name: SUCCESS });
    await waitFor(() =>
      expect(useGlobalStore.getState().user?.email).toBe("neu@example.org")
    );
  });

  it.each([
    [`${PATH}?token=used-token`, 1],
    [PATH, 0],
  ])("tells that the link cannot be used (%s)", async (path, requests) => {
    vi.mocked(MFApi.confirmEmailChange).mockRejectedValue(
      apiError(400, { errorcode: "token_invalid" })
    );
    renderRoutes(ROUTES, path);

    if (requests) {
      confirm();
    }

    expect(
      await screen.findByRole("heading", { name: INVALID })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Zu meinem Konto" })
    ).toHaveAttribute("href", "/konto");
    expect(MFApi.confirmEmailChange).toHaveBeenCalledTimes(requests);
  });

  it("can be tried again when no answer arrives", async () => {
    vi.mocked(MFApi.confirmEmailChange)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(answer({ success: true }));
    renderRoutes(ROUTES, `${PATH}?token=retry-token`);

    confirm();
    await screen.findByRole("alert");
    confirm();

    expect(
      await screen.findByRole("heading", { name: SUCCESS })
    ).toBeInTheDocument();
  });
});
