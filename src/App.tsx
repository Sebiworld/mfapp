import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import "dayjs/locale/de";
import { ThemeProvider, THEME_ID } from "@mui/material/styles";

import { Layout } from "@core/Layout";
import { AuthGate } from "@core/AuthGate";
import { SplashScreen } from "@core/splashScreen/SplashScreen";
import { markSplashGone } from "@core/splashScreen/splashSignal";
import { useSplashHold } from "@core/splashScreen/useSplashHold";
import { GlobalStylesElement } from "@styles/global/GlobalStylesElement";

import "react-toastify/dist/ReactToastify.css";
import { useGlobalStore } from "./store/global.store";
import { selectIsInitialized } from "./store/initialization/initialization.selectors";
import { useHandleRegistrationConfirm } from "@utils/hooks/useHandleRegistrationConfirm";
import { useReloadOnNewVersion } from "@utils/hooks/useReloadOnNewVersion";
import { useStorageBlockedReset } from "@api/hooks/useStorageBlockedReset";
import { mfTheme } from "@styles/theme/mfTheme";
import { CssBaseline, Typography } from "@mui/material";

import { ScrollRestoration } from "react-router";
import { useInitializeApp } from "@api/hooks/useInitialization";
import { selectIsMaintenanceModeActive } from "./store/configuration/configuration.selectors";
import { useTrackNavigation } from "@pages/page/templateContents/projectRole/functions/roleNavigation";
import { AppContextPage } from "./context/appContext/AppContextPage";

export const App = () => {
  const isInitialized = useGlobalStore(selectIsInitialized);
  useHandleRegistrationConfirm();
  useReloadOnNewVersion();
  useStorageBlockedReset();
  useTrackNavigation();

  const isMaintenanceModeActive = useGlobalStore(selectIsMaintenanceModeActive);

  useInitializeApp();

  const isSplashHeld = useSplashHold(isInitialized);

  return (
    <>
      <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
        <CssBaseline />
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="de">
          <GlobalStylesElement></GlobalStylesElement>
          <ScrollRestoration />
          <AppContextPage />

          {!isMaintenanceModeActive && (
            <AuthGate>
              <Layout />
            </AuthGate>
          )}

          <SplashScreen visible={isSplashHeld} onExited={markSplashGone} />

          <SplashScreen
            visible={isMaintenanceModeActive}
            variant="maintenance"
            message={
              <>
                <Typography variant="h6" className="title">
                  Kurze Pause - Wir sind gleich wieder für dich da.
                </Typography>
                <Typography variant="body1">
                  Wir führen gerade wichtige Updates durch. Bitte versuch es in
                  einigen Minuten erneut. (Die Musical-Fabrik Website befindet
                  sich gerade im Wartungsmodus.)
                </Typography>
              </>
            }
          />
        </LocalizationProvider>
      </ThemeProvider>
    </>
  );
};
