import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MFApi } from "@api/axios/mfApi";
import { useGlobalStore } from "@src/store/global.store";
import { RegistrationPage } from "../registrationPage/RegistrationPage";
import {
  answer,
  apiError,
  fill,
  press,
  renderRoutes,
  storeGuest,
} from "./accountTestUtils";

vi.mock("@api/axios/mfApi", () => ({
  MFApi: {
    register: vi.fn(),
    resendRegistration: vi.fn(),
  },
}));

const ROUTES = [{ path: "/registrieren", element: <RegistrationPage /> }];

/** Fills the form completely and sends it. */
const register = (): void => {
  fill("Vorname", "Anna");
  fill("Nachname", "Muster");
  fill("E-Mail", "anna@example.org");
  fireEvent.click(screen.getByRole("checkbox"));
  press("Konto anlegen");
};

describe("RegistrationPage", () => {
  beforeEach(() => {
    storeGuest();
    vi.mocked(MFApi.register).mockReset();
    vi.mocked(MFApi.register).mockResolvedValue(answer({ success: true }, 202));
    vi.mocked(MFApi.resendRegistration).mockReset();
    vi.mocked(MFApi.resendRegistration).mockResolvedValue(
      answer({ success: true }, 202)
    );
  });

  it("shows the not-found card while the switch is off", () => {
    storeGuest(false);
    renderRoutes(ROUTES, "/registrieren");

    expect(
      screen.getByRole("heading", { name: "Seite nicht gefunden (404)" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Konto anlegen" })).toBeNull();
  });

  it("shows neither form nor not-found before the configuration", () => {
    storeGuest(false);
    useGlobalStore.setState((state) => {
      state.intializedParts = { configuration: false };
      return state;
    });
    renderRoutes(ROUTES, "/registrieren");

    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("asks for no password and links the privacy policy", () => {
    renderRoutes(ROUTES, "/registrieren");

    expect(screen.queryByLabelText(/Passwort/)).toBeNull();
    expect(
      screen.getByRole("link", { name: "Datenschutzerklärung" })
    ).toHaveAttribute("href", "/datenschutz/");
  });

  it("shows the photo line with the form and links to the login", () => {
    renderRoutes(ROUTES, "/registrieren");

    expect(screen.getByText("Schön, dass du dazukommst.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Anmelden" })).toHaveAttribute(
      "href",
      "/anmelden"
    );
  });

  it("sends the data and then offers to send the mail again", async () => {
    renderRoutes(ROUTES, "/registrieren");

    register();

    expect(
      await screen.findByRole("heading", {
        name: "Fast geschafft – prüf deine E-Mails",
      })
    ).toBeInTheDocument();
    expect(MFApi.register).toHaveBeenCalledWith({
      first_name: "Anna",
      last_name: "Muster",
      email: "anna@example.org",
      privacy_accepted: true,
      website: "",
    });

    // The answer is a plain card.
    expect(screen.queryByText("Schön, dass du dazukommst.")).toBeNull();

    press("E-Mail erneut senden");

    await waitFor(() =>
      expect(MFApi.resendRegistration).toHaveBeenCalledWith({
        email: "anna@example.org",
      })
    );
    expect(await screen.findByRole("status")).toBeInTheDocument();
  });

  it("requires every field and the checkbox", async () => {
    renderRoutes(ROUTES, "/registrieren");

    press("Konto anlegen");

    expect(await screen.findAllByText("Pflichtfeld")).toHaveLength(3);
    expect(
      screen.getByText("Bitte bestätige die Datenschutzerklärung.")
    ).toBeInTheDocument();
    expect(MFApi.register).not.toHaveBeenCalled();
  });

  it("shows the field errors of the backend at the fields", async () => {
    vi.mocked(MFApi.register).mockRejectedValue(
      apiError(400, {
        errorcode: "invalid_parameters",
        fields: {
          first_name: "required",
          email: "invalid_email",
          privacy_accepted: "privacy_not_accepted",
        },
      })
    );
    renderRoutes(ROUTES, "/registrieren");

    register();

    await waitFor(() =>
      expect(screen.getByLabelText(/^Vorname/)).toHaveAccessibleDescription(
        "Pflichtfeld"
      )
    );
    expect(screen.getByLabelText(/^E-Mail/)).toHaveAccessibleDescription(
      "Bitte gib eine gültige E-Mail-Adresse ein."
    );
    expect(
      screen.getByText("Bitte bestätige die Datenschutzerklärung.")
    ).toBeInTheDocument();
  });

  it("asks to wait when too many requests arrived", async () => {
    vi.mocked(MFApi.register).mockRejectedValue(
      apiError(429, { errorcode: "too_many_requests" })
    );
    renderRoutes(ROUTES, "/registrieren");

    register();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Zu viele Anfragen"
    );
  });
});
