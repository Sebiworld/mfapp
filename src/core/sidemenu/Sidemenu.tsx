import * as React from "react";
import ThemeSelect from "@components/ThemeSelect";
import { sidemenuStyles } from "./sidemenu.styles";
import { useTranslation } from "react-i18next";
import { useGlobalStore } from "@src/store/global.store";
import {
  Box,
  Button,
  Drawer,
  IconButton,
  List,
  Stack,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { isValidArray } from "@utils/functions/isValidArray";
import { MenueItem } from "./components/MenueItem";
import { Link as RouterLink, useLocation } from "react-router";
import { useCallback, useMemo } from "react";
import { SectionSpacer } from "@components/sectionSpacer/SectionSpacer";
import { selectCurrentUser } from "@src/store/auth/auth.selectors";
import {
  selectIsLoginActivated,
  selectIsRegistrationActivated,
  selectMenues,
} from "@src/store/configuration/configuration.selectors";
import { AuthCard } from "./components/authCard/AuthCard";
import { MfLogo } from "@components/mfLogo/MfLogo";

export interface SidemenuProps {
  sidemenuOpen: boolean;
  setSidemenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export const Sidemenu = ({ sidemenuOpen, setSidemenuOpen }: SidemenuProps) => {
  const { t } = useTranslation();
  const currentUser = useGlobalStore(selectCurrentUser);
  const location = useLocation();

  const loadedMenues = useGlobalStore(selectMenues);
  const isLoginActivated = useGlobalStore(selectIsLoginActivated);
  const isRegistrationActivated = useGlobalStore(selectIsRegistrationActivated);
  // Where the login returns to afterwards.
  const returnState = {
    from: `${location.pathname}${location.search}${location.hash}`,
  };

  const menueItems = React.useMemo(() => {
    const items = [];

    if (isValidArray(loadedMenues?.main_navigation)) {
      items.push(...loadedMenues.main_navigation);
    }

    if (isValidArray(loadedMenues?.secondary_navigation)) {
      items.push(...loadedMenues.secondary_navigation);
    }

    return items;
  }, [loadedMenues]);

  const closeSidemenu = useCallback(() => {
    setSidemenuOpen(false);
  }, [setSidemenuOpen]);

  // TODO: Prüfen, ob initializeConfig richtig eingebunden ist
  // Neuen Hook einbauen und bei der Initialisierung der App aufrufen

  const footerMode = useMemo(() => {
    if (!isLoginActivated) {
      return "logo";
    }

    if (!currentUser?.isLoggedIn) {
      return "login";
    }

    if (!currentUser?.roles?.some((role) => role?.name === "vereinsmitglied")) {
      return "mitglied-werden";
    }

    return "logo";
  }, [isLoginActivated, currentUser?.isLoggedIn, currentUser?.roles]);

  const versionNumber = useMemo(() => {
    return __VERSION__;
  }, []);

  return (
    <>
      <Drawer open={sidemenuOpen} onClose={closeSidemenu} sx={sidemenuStyles}>
        <Box className="sidemenu-header">
          <Stack className="header-left">
            <ThemeSelect></ThemeSelect>
          </Stack>

          <Stack className="header-right">
            <IconButton
              id="close-icon"
              aria-label={t("sidemenu.close")}
              sx={{ position: "initial" }}
              onClick={closeSidemenu}
            >
              <CloseIcon></CloseIcon>
            </IconButton>
          </Stack>
        </Box>

        {!currentUser?.isLoggedIn && <Box className="sidemenu-subheader" />}

        <Box className="sidemenu-content">
          {/* Inside the scrolling area: the tall greeting must not push the menu out of low screens. */}
          <AuthCard
            user={currentUser}
            setSidemenuOpen={setSidemenuOpen}
          ></AuthCard>

          {!!menueItems?.length && (
            <Box className="nav-container">
              <Typography className="nav-title">
                {t("sidemenu.menu")}
              </Typography>

              <List component="nav" className="navigation-list">
                {/* <ListItem>
                  <ListItemButton
                    component={NavLink}
                    to="/shop"
                    disabled
                    onClick={closeSidemenu}
                  >
                    Merch-Shop
                  </ListItemButton>
                </ListItem>

                <ListItem>
                  <ListItemButton
                    component={NavLink}
                    to="/events"
                    disabled
                    onClick={closeSidemenu}
                  >
                    Probenplan
                  </ListItemButton>
                </ListItem> */}

                {menueItems.map((item) => (
                  <MenueItem
                    key={item.id}
                    item={item}
                    onClick={closeSidemenu}
                  ></MenueItem>
                ))}
              </List>
            </Box>
          )}
        </Box>

        <Box className={`sidemenu-footer mode-${footerMode}`}>
          {footerMode === "login" && (
            <>
              <Typography className="guest-title" component="h2">
                {t("sidemenu.members_title")}
              </Typography>

              <Typography className="guest-text">
                {t("sidemenu.members_text")}
              </Typography>

              <Box
                className={`guest-actions${isRegistrationActivated ? "" : " single"}`}
              >
                <Button
                  variant="contained"
                  color="primary"
                  component={RouterLink}
                  to="/anmelden"
                  state={returnState}
                  onClick={closeSidemenu}
                >
                  {t("auth.login")}
                </Button>

                {isRegistrationActivated && (
                  <Button
                    variant="outlined"
                    color="inherit"
                    component={RouterLink}
                    to="/registrieren"
                    state={returnState}
                    onClick={closeSidemenu}
                  >
                    {t("sidemenu.register")}
                  </Button>
                )}
              </Box>
            </>
          )}

          {footerMode === "mitglied-werden" && (
            <Button
              variant="contained"
              color="primary"
              size="medium"
              component={RouterLink}
              to={{ pathname: "/", hash: "#mitglied-werden" }}
              onClick={closeSidemenu}
            >
              {t("footer.cta")}
            </Button>
          )}

          {footerMode === "logo" && (
            <Box
              className="logo-container"
              component={RouterLink}
              to="/"
              onClick={closeSidemenu}
            >
              <MfLogo layout="vertical"></MfLogo>
            </Box>
          )}

          {!!versionNumber && (
            <Box className="version-number">v{versionNumber}</Box>
          )}

          <SectionSpacer
            logo={footerMode !== "logo" ? "wide" : undefined}
            position="top"
          ></SectionSpacer>
        </Box>
      </Drawer>
    </>
  );
};
