import { globalFontsStyles } from "./fonts.styles";
import { globalContentStyles } from "./content.styles";
import { globalVariablesStyles } from "./variables.styles";
import { toastifyStyles } from "./vendors/toastify.styles";
import { useGlobalStore } from "@src/store/global.store";
import { selectGlobalCss } from "@src/store/configuration/configuration.selectors";
import { selectIsAwaitingStoredLogin } from "@src/store/auth/auth.selectors";
import { useMemo } from "react";
import { GlobalStyles, Interpolation, Theme } from "@mui/material";
import { globalAspectRatioStyles } from "./aspect-ratio.styles";
import { globalTouchTargetStyles } from "./touchTargets.styles";
import { lightgalleryStyles } from "./vendors/lightgallery.styles";
import "react-virtualized/styles.css";

export const GlobalStylesElement = () => {
  // The colours of the last shown project belong to the stored login's data: they wait for its check like the
  // shell does (`AuthGate`).
  const isAwaitingStoredLogin = useGlobalStore(selectIsAwaitingStoredLogin);
  const storedGlobalCss = useGlobalStore(selectGlobalCss);
  const globalCss = isAwaitingStoredLogin ? undefined : storedGlobalCss;

  const styles = useMemo(() => {
    const output: Interpolation<Theme> = [
      ...globalVariablesStyles,
      ...globalContentStyles,
      ...globalFontsStyles,
      ...globalAspectRatioStyles,
      ...globalTouchTargetStyles,
      ...toastifyStyles,
      ...lightgalleryStyles,

      // Add global Css variables if set:
      globalCss ? { ":root": globalCss } : {},
    ];

    return output;
  }, [globalCss]);

  return <GlobalStyles styles={styles} />;
};
