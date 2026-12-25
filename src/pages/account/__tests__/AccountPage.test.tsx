import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useLocation } from "react-router";
import { MFApi } from "@api/axios/mfApi";
import { useGlobalStore } from "@src/store/global.store";
import { takePendingToast } from "@utils/functions/reloadApp";
import { UserDto } from "@models/user-dto.model";
import { AccountPage } from "../accountPage/AccountPage";
import {
  answer,
  apiError,
  expectPasswordToggle,
  mockReload,
  reload,
  renderRoutes,
  restoreLocation,
  storeGuest,
} from "./accountTestUtils";

vi.mock("@api/axios/mfApi", () => ({
  MFApi: {
    updateProfile: vi.fn(),
    changeEmail: vi.fn(),
    changePassword: vi.fn(),
    logoutAll: vi.fn(),
    deleteAccount: vi.fn(),
    loginAccess: vi.fn(),
    getCurrentUser: vi.fn(),
  },
}));

vi.mock("@api/hooks/useReset", async () => {
  const { discardSessionData } = await import("@api/session/accountSession");

  return {
    useReset: () => ({
      reset: async (includeAuth?: boolean) => discardSessionData(includeAuth),
      reinitialize: async () => undefined,
    }),
  };
});

const USER: UserDto = {
  id: "7",
  name: "anna.muster",
  first_name: "Anna",
  last_name: "Muster",
  birthdate: "17.05.1990",
  email: "anna@example.org",
  account_managed_in_admin: false,
  isLoggedIn: true,
  hash: "h1",
};

/** Shows where the visitor was sent and with which return path. */
const LoginProbe = (): React.ReactElement => {
  const location = useLocation();

  return (
    <div>
      login page, back to{" "}
      {(location.state as { from?: string } | null)?.from ?? "nowhere"}
    </div>
  );
};

const ROUTES = [
  { path: "/konto", element: <AccountPage /> },
  { path: "/anmelden", element: <LoginProbe /> },
  { path: "/", element: <div>home page</div> },
];

/** Stores a signed-in account. */
const storeAccount = (user: Partial<UserDto> = {}): void => {
  storeGuest();
  useGlobalStore.setState({
    user: { ...USER, ...user },
    accessToken: "access-1",
    refreshToken: "refresh-1",
  });
};

/** The row of a stored value, to tell the equally named fields apart. */
const row = (label: string): ReturnType<typeof within> => {
  const term = screen.getByText(label, { selector: "dt" });

  return within(term.closest(".account-row") as HTMLElement);
};

/** Opens the form of a row. */
const open = (label: string, action = "ändern"): void => {
  fireEvent.click(screen.getByRole("button", { name: `${label} ${action}` }));
};

/** Types into a field of a row. */
const type = (name: string, label: string, value: string): void => {
  fireEvent.change(
    row(name).getByLabelText(new RegExp(`^${label}`), { selector: "input" }),
    { target: { value } }
  );
};

/** Presses a button of a row. */
const click = (name: string, button: string): void => {
  fireEvent.click(row(name).getByRole("button", { name: button }));
};

/** Waits for the message of a row. */
const expectDone = async (name: string, text: string): Promise<void> => {
  await waitFor(() =>
    expect(row(name).getByRole("status")).toHaveTextContent(text)
  );
};

/** Opens the dialog behind a button of the page. */
const ask = async (name: string): Promise<HTMLElement> => {
  fireEvent.click(screen.getByRole("button", { name }));

  return screen.findByRole("dialog");
};

/** A request that stays unanswered until the test ends it. */
const holdRequest = (): { request: Promise<never>; end: () => void } => {
  let end = (): void => undefined;
  const request = new Promise<never>((_, reject) => {
    end = () => reject(new Error("ended"));
  });

  return { request, end };
};

/** Gives a closing dialog the time to fade out: right after closing it is still in the page. */
const outlastFade = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 600));

/** Waits until no dialog is left. */
const expectNoDialog = async (): Promise<void> => {
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  );
};

describe("AccountPage", () => {
  beforeEach(() => {
    mockReload();
    for (const request of Object.values(MFApi)) {
      vi.mocked(request as () => unknown).mockReset();
    }
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(USER));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "clear").mockImplementation(() => undefined);
    storeAccount();
  });

  afterEach(() => {
    vi.mocked(console.error).mockRestore();
    vi.mocked(console.clear).mockRestore();
    restoreLocation();
  });

  it("sends a guest to the login with the way back", () => {
    storeGuest();
    renderRoutes(ROUTES, "/konto");

    expect(screen.getByText("login page, back to /konto")).toBeInTheDocument();
  });

  it("heads the page with the name and address, without the user name", () => {
    renderRoutes(ROUTES, "/konto");

    expect(
      screen.getByRole("heading", { level: 1, name: "Anna Muster" })
    ).toBeInTheDocument();
    expect(screen.getAllByText("anna@example.org")).toHaveLength(2);
    expect(screen.queryByText("anna.muster")).not.toBeInTheDocument();
    expect(row("Geburtstag").getByText("17.05.1990")).toBeInTheDocument();
  });

  it("says nothing about the admin to a normal account", () => {
    renderRoutes(ROUTES, "/konto");

    expect(document.body).not.toHaveTextContent(/Admin/);
  });

  describe("rows", () => {
    it("opens one form at a time and focuses its first field", () => {
      renderRoutes(ROUTES, "/konto");

      open("Name");

      expect(screen.getByLabelText("Vorname")).toHaveFocus();
      // The button is out of sight while its form is open, so it has no name to search for.
      const trigger = row("Name").getByText("Ändern");
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(trigger).not.toBeVisible();

      open("E-Mail-Adresse");

      expect(screen.queryByLabelText("Vorname")).not.toBeInTheDocument();
      expect(screen.getByLabelText("Neue E-Mail-Adresse")).toHaveFocus();
      expect(
        screen.getByRole("button", { name: "Name ändern" })
      ).toHaveAttribute("aria-expanded", "false");
    });

    it.each(["Abbrechen", "Escape"])(
      "discards the input with %s and returns to the button",
      (way) => {
        renderRoutes(ROUTES, "/konto");
        open("Name");
        type("Name", "Vorname", "Anne");

        if (way === "Escape") {
          fireEvent.keyDown(screen.getByLabelText("Vorname"), {
            key: "Escape",
          });
        } else {
          click("Name", "Abbrechen");
        }

        expect(screen.queryByLabelText("Vorname")).not.toBeInTheDocument();
        expect(
          screen.getByRole("button", { name: "Name ändern" })
        ).toHaveFocus();
        expect(MFApi.updateProfile).not.toHaveBeenCalled();

        open("Name");
        expect(screen.getByLabelText("Vorname")).toHaveValue("Anna");
      }
    );

    it("closes after saving, reports it and keeps the focus", async () => {
      vi.mocked(MFApi.updateProfile).mockResolvedValue(answer(USER));
      renderRoutes(ROUTES, "/konto");
      open("Name");

      click("Name", "Speichern");

      await expectDone("Name", "Dein Name ist gespeichert.");
      expect(screen.queryByLabelText("Vorname")).not.toBeInTheDocument();
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Name ändern" })
        ).toHaveFocus()
      );
    });
  });

  describe("profile", () => {
    /** The birthday field. */
    const birthday = (): HTMLInputElement =>
      screen.getByLabelText(/^Geburtstag/, { selector: "input" });

    /** Saves the birthday and returns what was sent for it. */
    const save = async (): Promise<unknown> => {
      click("Geburtstag", "Speichern");
      await expectDone("Geburtstag", "Dein Geburtstag ist gespeichert.");

      const body = vi.mocked(MFApi.updateProfile).mock.calls[0]?.[0];
      // Nothing but the own field: everything sent would overwrite what the account holds by now.
      expect(Object.keys(body ?? {})).toEqual(["birthdate"]);

      return body?.birthdate;
    };

    beforeEach(() => {
      vi.mocked(MFApi.updateProfile).mockResolvedValue(answer(USER));
    });

    /**
     * Tells the picker what kind of pointer the device has: it offers a typeable field only for a precise one.
     * @param isPrecise `true` for a mouse.
     */
    const stubPointer = (isPrecise: boolean): void => {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: isPrecise && query.includes("pointer: fine"),
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
      }));
    };

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    describe("with a mouse", () => {
      beforeEach(() => {
        stubPointer(true);
      });

      it("shows the stored birthday as day.month.year", () => {
        renderRoutes(ROUTES, "/konto");
        open("Geburtstag");

        expect(birthday()).toHaveValue("17.05.1990");
      });

      it("saves the birthday", async () => {
        vi.mocked(MFApi.updateProfile).mockResolvedValue(
          answer({ ...USER, birthdate: "01.02.1980" })
        );
        renderRoutes(ROUTES, "/konto");
        open("Geburtstag");

        type("Geburtstag", "Geburtstag", "01.02.1980");

        expect(await save()).toBe(Date.UTC(1980, 1, 1, 12) / 1000);
        expect(row("Geburtstag").getByText("01.02.1980")).toBeInTheDocument();
      });

      it("saves the name and sends nothing else", async () => {
        vi.mocked(MFApi.updateProfile).mockResolvedValue(
          answer({ ...USER, first_name: "Anne" })
        );
        renderRoutes(ROUTES, "/konto");
        open("Name");

        type("Name", "Vorname", "Anne");
        click("Name", "Speichern");

        await expectDone("Name", "Dein Name ist gespeichert.");
        expect(MFApi.updateProfile).toHaveBeenCalledWith({
          first_name: "Anne",
          last_name: "Muster",
        });
        expect(
          Object.keys(vi.mocked(MFApi.updateProfile).mock.calls[0][0])
        ).toEqual(["first_name", "last_name"]);
        expect(useGlobalStore.getState().user?.first_name).toBe("Anne");
        expect(row("Name").getByText("Anne Muster")).toBeInTheDocument();
      });

      it("keeps an unchanged birthday", async () => {
        renderRoutes(ROUTES, "/konto");
        open("Geburtstag");

        expect(await save()).toBe(Date.UTC(1990, 4, 17, 12) / 1000);
      });

      it("removes the birthday", async () => {
        vi.mocked(MFApi.updateProfile).mockResolvedValue(
          answer({ ...USER, birthdate: "" })
        );
        renderRoutes(ROUTES, "/konto");
        open("Geburtstag");

        fireEvent.click(row("Geburtstag").getByTitle("Wert leeren"));

        expect(await save()).toBeNull();
        expect(
          row("Geburtstag").getByText("Nicht angegeben")
        ).toBeInTheDocument();
        expect(
          screen.getByRole("button", { name: "Geburtstag hinzufügen" })
        ).toBeInTheDocument();
      });

      it.each(["01.02.1880", "01.02.2999", "31.MM.JJJJ"])(
        "does not send %s",
        async (input) => {
          storeAccount({ birthdate: "" });
          renderRoutes(ROUTES, "/konto");
          open("Geburtstag", "hinzufügen");
          fireEvent.focus(birthday());

          if (input.includes("MM")) {
            // Only the day is typed: the field has no date yet, but it is not empty either.
            fireEvent.click(birthday());
            fireEvent.change(birthday(), { target: { value: input } });
          } else {
            type("Geburtstag", "Geburtstag", input);
          }

          click("Geburtstag", "Speichern");

          expect(
            await row("Geburtstag").findByText(
              "Bitte gib ein gültiges Datum ein."
            )
          ).toBeInTheDocument();
          expect(MFApi.updateProfile).not.toHaveBeenCalled();
        }
      );
    });

    it("opens a German calendar dialog on a touch screen", async () => {
      stubPointer(false);
      renderRoutes(ROUTES, "/konto");
      open("Geburtstag");

      fireEvent.click(birthday());

      const dialog = await screen.findByRole("dialog");
      for (const name of ["Löschen", "Abbrechen", "OK"]) {
        expect(
          within(dialog).getByRole("button", { name })
        ).toBeInTheDocument();
      }

      // Escape in the picker closes the picker only.
      fireEvent.keyDown(within(dialog).getByRole("button", { name: "OK" }), {
        key: "Escape",
      });
      expect(
        screen.getByText("Geburtstag", { selector: "dt" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Speichern", hidden: true })
      ).toBeInTheDocument();
    });

    it("describes the date field with its hint", () => {
      renderRoutes(ROUTES, "/konto");
      open("Geburtstag");

      expect(birthday()).toHaveAccessibleDescription(
        "Zum Beispiel 24.12.1990. Freiwillig."
      );
      expect(birthday()).toHaveFocus();
    });

    it("shows the name errors of the backend", async () => {
      vi.mocked(MFApi.updateProfile).mockRejectedValue(
        apiError(400, {
          errorcode: "invalid_parameters",
          fields: { last_name: "required" },
        })
      );
      renderRoutes(ROUTES, "/konto");
      open("Name");

      click("Name", "Speichern");

      expect(await row("Name").findByText("Pflichtfeld")).toBeInTheDocument();
      expect(screen.getByLabelText("Nachname")).toHaveFocus();
    });

    it("explains a refused date at the birthday", async () => {
      vi.mocked(MFApi.updateProfile).mockRejectedValue(
        apiError(400, {
          errorcode: "invalid_parameters",
          fields: { birthdate: "invalid_date" },
        })
      );
      renderRoutes(ROUTES, "/konto");
      open("Geburtstag");

      click("Geburtstag", "Speichern");

      expect(
        await row("Geburtstag").findByText("Bitte gib ein gültiges Datum ein.")
      ).toBeInTheDocument();
    });

    it("ends the session when the backend does not know the login", async () => {
      vi.mocked(MFApi.updateProfile).mockRejectedValue(
        apiError(401, { errorcode: "user_not_logged_in" })
      );
      renderRoutes(ROUTES, "/konto");
      open("Name");

      click("Name", "Speichern");

      await waitFor(() => expect(reload).toHaveBeenCalled());
      expect(useGlobalStore.getState().refreshToken).toBeUndefined();
      expect(takePendingToast()?.type).toBe("warning");
    });
  });

  describe("e-mail address", () => {
    const AREA = "E-Mail-Adresse";

    /** Sends the form. */
    const send = (): void => {
      open(AREA);
      type(AREA, "Neue E-Mail-Adresse", "neu@example.org");
      type(AREA, "Dein aktuelles Passwort", "current password");
      click(AREA, "Link schicken");
    };

    it("announces the confirmation link", async () => {
      vi.mocked(MFApi.changeEmail).mockResolvedValue(
        answer({ success: true }, 202)
      );
      renderRoutes(ROUTES, "/konto");

      send();

      await expectDone(AREA, "Schau in dein neues Postfach");
      expect(MFApi.changeEmail).toHaveBeenCalledWith({
        email: "neu@example.org",
        password: "current password",
      });
      expect(
        screen.queryByLabelText("Neue E-Mail-Adresse")
      ).not.toBeInTheDocument();
    });

    it.each([
      [403, { errorcode: "wrong_password" }, "Das Passwort stimmt nicht."],
      [
        400,
        { errorcode: "invalid_parameters", fields: { email: "same_email" } },
        "Das ist schon deine Adresse.",
      ],
      [429, { errorcode: "too_many_requests" }, "Zu viele Anfragen"],
    ])("explains a %s answer %o", async (status, body, text) => {
      vi.mocked(MFApi.changeEmail).mockRejectedValue(apiError(status, body));
      renderRoutes(ROUTES, "/konto");

      send();

      expect(await row(AREA).findByText(new RegExp(text))).toBeInTheDocument();
      expect(row(AREA).getByRole("status")).toBeEmptyDOMElement();
    });

    it("can show the password", () => {
      renderRoutes(ROUTES, "/konto");
      open(AREA);

      expectPasswordToggle("Dein aktuelles Passwort");
    });
  });

  describe("password", () => {
    const AREA = "Passwort";

    /** Sends the form. */
    const send = (next = "new password 123"): void => {
      open(AREA);
      type(AREA, "Aktuelles Passwort", "current password");
      type(AREA, "Neues Passwort", next);
      click(AREA, "Passwort ändern");
    };

    beforeEach(() => {
      vi.mocked(MFApi.loginAccess).mockResolvedValue(
        answer({ access_token: "access-3", refresh_token: "refresh-3" })
      );
    });

    it("keeps this device signed in with new tokens", async () => {
      vi.mocked(MFApi.changePassword).mockResolvedValue(
        answer({ refresh_token: "refresh-2", username: USER.name })
      );
      renderRoutes(ROUTES, "/konto");

      send();

      await expectDone(AREA, "Dein Passwort ist geändert");
      expect(MFApi.changePassword).toHaveBeenCalledWith({
        current_password: "current password",
        password: "new password 123",
      });
      expect(MFApi.loginAccess).toHaveBeenCalledWith("refresh-2");
      expect(useGlobalStore.getState().accessToken).toBe("access-3");
      expect(useGlobalStore.getState().refreshToken).toBe("refresh-3");
      expect(useGlobalStore.getState().user?.id).toBe(USER.id);
      expect(reload).not.toHaveBeenCalled();
    });

    it("shows a wrong current password at its field", async () => {
      vi.mocked(MFApi.changePassword).mockRejectedValue(
        apiError(403, { errorcode: "wrong_password" })
      );
      renderRoutes(ROUTES, "/konto");

      send();

      expect(
        await row(AREA).findByText("Das Passwort stimmt nicht.")
      ).toBeInTheDocument();
      expect(useGlobalStore.getState().refreshToken).toBe("refresh-1");
      expect(MFApi.loginAccess).not.toHaveBeenCalled();
    });

    it.each(["client", "backend"])(
      "refuses a short password (%s check)",
      async (who) => {
        vi.mocked(MFApi.changePassword).mockRejectedValue(
          apiError(400, {
            errorcode: "invalid_parameters",
            fields: { password: "password_too_short" },
          })
        );
        renderRoutes(ROUTES, "/konto");

        send(who === "client" ? "short" : "long enough here");

        expect(
          await row(AREA).findByText("Mindestens 10 Zeichen.", {
            selector: ".Mui-error",
          })
        ).toBeInTheDocument();
        expect(MFApi.changePassword).toHaveBeenCalledTimes(
          who === "client" ? 0 : 1
        );
      }
    );

    it("renews an expired access token and sends the change again", async () => {
      vi.mocked(MFApi.loginAccess)
        .mockReset()
        .mockResolvedValueOnce(
          answer({ access_token: "access-2", refresh_token: "refresh-2" })
        )
        .mockResolvedValueOnce(
          answer({ access_token: "access-4", refresh_token: "refresh-4" })
        );
      vi.mocked(MFApi.changePassword)
        .mockRejectedValueOnce(
          apiError(400, { errorcode: "access_token_expired" })
        )
        .mockResolvedValue(
          answer({ refresh_token: "refresh-3", username: USER.name })
        );
      renderRoutes(ROUTES, "/konto");

      send();

      await expectDone(AREA, "Dein Passwort ist geändert");
      expect(MFApi.loginAccess).toHaveBeenNthCalledWith(2, "refresh-3");
      expect(useGlobalStore.getState().refreshToken).toBe("refresh-4");
    });

    it("keeps the new refresh token when the renewal gets no answer", async () => {
      vi.mocked(MFApi.changePassword).mockResolvedValue(
        answer({ refresh_token: "refresh-2", username: USER.name })
      );
      vi.mocked(MFApi.loginAccess).mockReset().mockRejectedValue(new Error());
      renderRoutes(ROUTES, "/konto");

      send();

      await expectDone(AREA, "Dein Passwort ist geändert");
      expect(useGlobalStore.getState().refreshToken).toBe("refresh-2");
    });

    it("tells a password manager which account it is, and can show both passwords", () => {
      renderRoutes(ROUTES, "/konto");
      open(AREA);

      expect(
        document.querySelector('input[autocomplete="username"]')
      ).toHaveValue(USER.name);
      expect(
        row(AREA).getAllByRole("button", { name: "Passwort anzeigen" })
      ).toHaveLength(2);
    });
  });

  describe("sign out everywhere", () => {
    const OPEN = "Auf allen Geräten abmelden";

    /** Confirms the question. */
    const confirm = async (): Promise<HTMLElement> => {
      const dialog = await ask(OPEN);
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Überall abmelden" })
      );

      return dialog;
    };

    it("asks first and does nothing when cancelled", async () => {
      renderRoutes(ROUTES, "/konto");

      const dialog = await ask(OPEN);
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Abbrechen" })
      );

      await expectNoDialog();
      expect(MFApi.logoutAll).not.toHaveBeenCalled();
    });

    it("ends the session and opens the home page", async () => {
      vi.mocked(MFApi.logoutAll).mockResolvedValue(answer({ success: true }));
      const router = renderRoutes(ROUTES, "/konto");

      await confirm();

      await waitFor(() => expect(reload).toHaveBeenCalled());
      expect(useGlobalStore.getState().refreshToken).toBeUndefined();
      expect(useGlobalStore.getState().user).toBeUndefined();
      expect(router.state.location.pathname).toBe("/");
      expect(takePendingToast()).toEqual({
        type: "success",
        message: "Du wurdest auf allen Geräten abgemeldet.",
      });
    });

    it("cannot be closed while the request runs", async () => {
      const { request, end } = holdRequest();
      vi.mocked(MFApi.logoutAll).mockReturnValue(request);
      renderRoutes(ROUTES, "/konto");

      const dialog = await confirm();

      await waitFor(() =>
        expect(
          within(dialog).getByRole("button", { name: "Abbrechen" })
        ).toBeDisabled()
      );
      fireEvent.keyDown(
        within(dialog).getByRole("button", { name: "Abbrechen" }),
        { key: "Escape" }
      );
      await outlastFade();
      expect(screen.getByRole("dialog")).toBeInTheDocument();

      end();
      await within(dialog).findByRole("alert");
    });

    it("cannot be triggered while the cancelled dialog fades out", async () => {
      renderRoutes(ROUTES, "/konto");

      const dialog = await ask(OPEN);
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Abbrechen" })
      );
      fireEvent.click(within(dialog).getByText("Überall abmelden"));

      await expectNoDialog();
      expect(MFApi.logoutAll).not.toHaveBeenCalled();
    });

    it("stays signed in when the request fails", async () => {
      vi.mocked(MFApi.logoutAll).mockRejectedValue(new Error("offline"));
      renderRoutes(ROUTES, "/konto");

      const dialog = await confirm();

      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "nicht geklappt"
      );
      expect(useGlobalStore.getState().refreshToken).toBe("refresh-1");
      expect(reload).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    const OPEN = "Konto löschen";

    /** Enters the password in the open dialog and confirms. */
    const confirm = (dialog: HTMLElement, password: string): void => {
      fireEvent.change(within(dialog).getByLabelText("Dein Passwort"), {
        target: { value: password },
      });
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Endgültig löschen" })
      );
    };

    it("needs the password", async () => {
      renderRoutes(ROUTES, "/konto");

      const dialog = await ask(OPEN);
      confirm(dialog, "");

      expect(
        await within(dialog).findByText("Pflichtfeld")
      ).toBeInTheDocument();
      expect(MFApi.deleteAccount).not.toHaveBeenCalled();
    });

    it("deletes nothing when cancelled and forgets the password", async () => {
      renderRoutes(ROUTES, "/konto");

      const dialog = await ask(OPEN);
      fireEvent.change(within(dialog).getByLabelText("Dein Passwort"), {
        target: { value: "current password" },
      });
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Abbrechen" })
      );
      await expectNoDialog();

      const again = await ask(OPEN);
      expect(within(again).getByLabelText("Dein Passwort")).toHaveValue("");
      expect(MFApi.deleteAccount).not.toHaveBeenCalled();
    });

    it("deletes after the confirmation and opens the home page", async () => {
      vi.mocked(MFApi.deleteAccount).mockResolvedValue(
        answer({ success: true })
      );
      const router = renderRoutes(ROUTES, "/konto");

      confirm(await ask(OPEN), "current password");

      await waitFor(() => expect(reload).toHaveBeenCalled());
      expect(MFApi.deleteAccount).toHaveBeenCalledWith({
        password: "current password",
      });
      expect(useGlobalStore.getState().refreshToken).toBeUndefined();
      expect(router.state.location.pathname).toBe("/");
      expect(takePendingToast()).toEqual({
        type: "success",
        message: "Dein Konto ist gelöscht.",
      });
    });

    it("shows a wrong password in the dialog", async () => {
      vi.mocked(MFApi.deleteAccount).mockRejectedValue(
        apiError(403, { errorcode: "wrong_password" })
      );
      renderRoutes(ROUTES, "/konto");

      const dialog = await ask(OPEN);
      confirm(dialog, "wrong");

      expect(
        await within(dialog).findByText("Das Passwort stimmt nicht.")
      ).toBeInTheDocument();
      expect(useGlobalStore.getState().refreshToken).toBe("refresh-1");
    });

    it("cannot be closed while the request runs", async () => {
      const { request, end } = holdRequest();
      vi.mocked(MFApi.deleteAccount).mockReturnValue(request);
      renderRoutes(ROUTES, "/konto");

      const dialog = await ask(OPEN);
      confirm(dialog, "current password");

      await waitFor(() =>
        expect(
          within(dialog).getByRole("button", { name: "Abbrechen" })
        ).toBeDisabled()
      );
      fireEvent.keyDown(within(dialog).getByLabelText("Dein Passwort"), {
        key: "Escape",
      });
      await outlastFade();
      expect(screen.getByRole("dialog")).toBeInTheDocument();

      end();
      await within(dialog).findByRole("alert");
    });

    it("cannot be submitted from the password field", async () => {
      renderRoutes(ROUTES, "/konto");

      const dialog = await ask(OPEN);
      const field = within(dialog).getByLabelText("Dein Passwort");
      fireEvent.change(field, { target: { value: "current password" } });

      // A browser submits a form on Enter through a submit button, or without one when it has a single field.
      expect(dialog.querySelector('[type="submit"]')).not.toBeInTheDocument();
      const isLeftToTheBrowser = fireEvent.submit(
        field.closest("form") as HTMLFormElement
      );
      await outlastFade();

      expect(isLeftToTheBrowser).toBe(false);
      expect(MFApi.deleteAccount).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("cannot be triggered while the cancelled dialog fades out", async () => {
      renderRoutes(ROUTES, "/konto");

      const dialog = await ask(OPEN);
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Abbrechen" })
      );
      // The password is gone by then; typing it again must not bring the deletion back.
      confirm(dialog, "current password");

      await expectNoDialog();
      expect(MFApi.deleteAccount).not.toHaveBeenCalled();
    });

    it("does not speak of the admin to a locked account", async () => {
      vi.mocked(MFApi.deleteAccount).mockRejectedValue(
        apiError(403, { errorcode: "account_managed_in_admin" })
      );
      renderRoutes(ROUTES, "/konto");

      const dialog = await ask(OPEN);
      confirm(dialog, "current password");

      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Das hat gerade nicht geklappt."
      );
      expect(document.body).not.toHaveTextContent(/Admin/);
    });
  });

  describe("account managed in the admin", () => {
    it("shows e-mail and password without a way to change or delete", () => {
      storeAccount({ account_managed_in_admin: true });
      renderRoutes(ROUTES, "/konto");

      expect(
        screen.getByText(
          "Dein Konto hat Zugang zum Admin. E-Mail-Adresse und Passwort änderst du deshalb dort."
        )
      ).toBeInTheDocument();
      for (const name of [
        "E-Mail-Adresse ändern",
        "Passwort ändern",
        "Konto löschen",
      ]) {
        expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
      }
      for (const name of ["Name ändern", "Auf allen Geräten abmelden"]) {
        expect(screen.getByRole("button", { name })).toBeInTheDocument();
      }
    });
  });
});
