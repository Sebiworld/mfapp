import { LazyPicture } from "@components/lazyPicture/LazyPicture";
import {
  ProjectPortraitDto,
  ProjectPortraitWithRoles,
} from "@models/project-role/project-portrait-dto.model";
import { ProjectRoleDto } from "@models/project-role/project-role-dto.model";
import { Box, Card, CardContent, Typography } from "@mui/material";
import { isValidArray } from "@utils/functions/isValidArray";
import { FC, useMemo } from "react";
import { ProjectRolePortraitBody } from "./ProjectRolePortraitBody";
import { parseHtml } from "@utils/functions/parseHtml";
import { getSeparableTitle } from "@utils/functions/getSeparableTitle";
import { ProjectRolePortraitDescriptionItem } from "./ProjectRolePortraitDescriptionItem";
import { usePortraitPlaceholder } from "./usePortraitPlaceholder";

interface ProjectRolePortraitProps {
  portrait: ProjectPortraitWithRoles | ProjectPortraitDto;
}

export const ProjectRolePortrait: FC<ProjectRolePortraitProps> = ({
  portrait,
}) => {
  const title = useMemo(() => {
    if (!portrait) {
      return "";
    }

    const separableTitle = getSeparableTitle(portrait);

    if (separableTitle) {
      return parseHtml(separableTitle);
    }

    return "";
  }, [portrait]);

  const placeholderUrl = usePortraitPlaceholder(portrait);

  const projectRoles = useMemo(() => {
    const portraitRoles = (portrait as ProjectPortraitWithRoles)?.projectRoles;
    if (!isValidArray(portraitRoles) || !portraitRoles.length) {
      return [] as ProjectRoleDto[];
    }

    return portraitRoles;
  }, [portrait]);

  return (
    <Card data-testid="project-role-portrait" className="project-role-portrait">
      <ProjectRolePortraitBody>
        <Box className="portrait-image aspect-ratio ar-3-4">
          <LazyPicture
            className="ar-content"
            image={portrait.main_image}
            sizes={[
              {
                width: 200,
              },
            ]}
            placeholder={placeholderUrl}
          ></LazyPicture>
        </Box>

        {/* <LazyPicture
          className="portrait-image"
          image={portrait.main_image}
          sizes={[
            {
              width: 400,
            },
          ]}
          placeholder={placeholderUrl}
        /> */}

        <CardContent>
          <Typography className="portrait-title" variant="h6" component="h4">
            {title}
          </Typography>

          {projectRoles.map((projectRole) => (
            <ProjectRolePortraitDescriptionItem
              key={projectRole.id}
              item={projectRole}
            />
          ))}
        </CardContent>
      </ProjectRolePortraitBody>
    </Card>
  );
};
