import { App } from "@src/App";
import { ErrorPage } from "@core/errorPage/ErrorPage";
import React from "react";
import { createBrowserRouter, Navigate, RouteObject } from "react-router";
import { CatchAllPage } from "./CatchAllPage";

const SecretCodePage = React.lazy(() =>
  import("@pages/games/secretCodePage/SecretCodePage").then((module) => ({
    default: module.SecretCodePage,
  }))
);
const AccountPage = React.lazy(() =>
  import("@pages/account/accountPage/AccountPage").then((module) => ({
    default: module.AccountPage,
  }))
);
const EmailConfirmPage = React.lazy(() =>
  import("@pages/account/emailConfirmPage/EmailConfirmPage").then((module) => ({
    default: module.EmailConfirmPage,
  }))
);
const LoginPage = React.lazy(() =>
  import("@pages/account/loginPage/LoginPage").then((module) => ({
    default: module.LoginPage,
  }))
);
const RegistrationPage = React.lazy(() =>
  import("@pages/account/registrationPage/RegistrationPage").then((module) => ({
    default: module.RegistrationPage,
  }))
);
const RegistrationConfirmPage = React.lazy(() =>
  import("@pages/account/registrationConfirmPage/RegistrationConfirmPage").then(
    (module) => ({
      default: module.RegistrationConfirmPage,
    })
  )
);
const PasswordForgotPage = React.lazy(() =>
  import("@pages/account/passwordForgotPage/PasswordForgotPage").then(
    (module) => ({
      default: module.PasswordForgotPage,
    })
  )
);
const PasswordResetPage = React.lazy(() =>
  import("@pages/account/passwordResetPage/PasswordResetPage").then(
    (module) => ({
      default: module.PasswordResetPage,
    })
  )
);

export const ROUTES: RouteObject[] = [
  {
    path: "/",
    Component: App,
    ErrorBoundary: ErrorPage,

    children: [
      {
        index: true,
        Component: CatchAllPage,
      },
      {
        path: "settings",
        element: <Navigate to="/konto" replace />,
      },
      {
        path: "konto",
        Component: AccountPage,
      },
      {
        path: "konto/email-bestaetigen",
        Component: EmailConfirmPage,
      },
      {
        path: "secret-code",
        Component: SecretCodePage,
      },
      {
        path: "anmelden",
        Component: LoginPage,
      },
      {
        path: "registrieren",
        Component: RegistrationPage,
      },
      {
        path: "registrieren/bestaetigen",
        Component: RegistrationConfirmPage,
      },
      {
        path: "passwort-vergessen",
        Component: PasswordForgotPage,
      },
      {
        path: "passwort-zuruecksetzen",
        Component: PasswordResetPage,
      },
      {
        path: "*",
        Component: CatchAllPage,
      },
    ],
  },
];

export const router = createBrowserRouter(ROUTES);
