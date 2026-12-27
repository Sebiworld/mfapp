import { ReactElement, ReactNode } from "react";
import { Box, Card, CardContent, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { accountPageStyles, accountPhotoStyles } from "./accountPage.styles";

const PHOTO = "/img/medicus-ensemble-account.webp";

export interface AccountPageShellProps {
  /** Heading and document title. */
  title: string;
  /** Shows the ensemble photo with this line beside the content. */
  photoCaption?: string;
  children: ReactNode;
}

/**
 * Document title of an account page. These pages stay out of search results.
 * @param title Name of the page.
 * @returns The head elements.
 */
export const AccountPageMeta = ({ title }: { title: string }): ReactElement => {
  const { t } = useTranslation();

  return (
    <>
      <title>{`${title} | ${t("account.seo_suffix")}`}</title>
      <meta name="robots" content="noindex" />
    </>
  );
};

/**
 * Frame of the account pages: a card with the heading, optionally beside the ensemble photo.
 * @param title Heading and document title.
 * @param photoCaption Line on the photo; without it there is no photo.
 * @param children Content below the heading.
 * @returns The page.
 */
export const AccountPageShell = ({
  title,
  photoCaption,
  children,
}: AccountPageShellProps): ReactElement => {
  if (photoCaption) {
    return (
      <Box component="main" sx={accountPhotoStyles}>
        <AccountPageMeta title={title} />

        <Box className="account-duo-frame">
          <Box className="account-duo">
            <Box className="account-photo">
              {/* Decoration; the box has its size before the image arrives. */}
              <img
                src={PHOTO}
                alt=""
                width={1200}
                height={769}
                decoding="async"
              />
              <p>{photoCaption}</p>
            </Box>

            <Box className="account-duo-content">
              <Typography variant="h4" component="h1">
                {title}
              </Typography>
              {children}
            </Box>
          </Box>
        </Box>
      </Box>
    );
  }

  return (
    <Box component="main" sx={accountPageStyles}>
      <AccountPageMeta title={title} />

      <Card className="account-card">
        <CardContent className="account-card-content">
          <Typography variant="h4" component="h1">
            {title}
          </Typography>
          {children}
        </CardContent>
      </Card>
    </Box>
  );
};
