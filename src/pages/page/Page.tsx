import { useCallback, useEffect, useRef, useState } from "react";
import { pageStyles } from "./page.styles";
// import WarningIcon from "@mui/icons-material/Warning";
import { useGlobalStore } from "@src/store/global.store";
import { PageContents } from "./pageContents/PageContents";
import { ProjectPage } from "./projectPage/ProjectPage";
import { LoadingOverlay } from "@components/loadingOverlay/LoadingOverlay";
import { LogoLoader } from "@components/logoLoader/LogoLoader";
import { Box } from "@mui/material";
import { useLocation } from "react-router";
import {
  isShowableStoredPage,
  selectPage,
} from "@src/store/pages/pages.selectors";
import { SeoHeaders } from "@components/SeoHeaders";
import { Breadcrumbs } from "@components/breadcrumbs/Breadcrumbs";
import { useAppContext } from "@src/context/appContext/useAppContext";
import { usePublicContentLinkTracking } from "@src/context/appContext/linkTracking";
import { usePagesApi } from "@api/hooks/usePagesApi";
import {
  findProjectOfPath,
  usePrefetchProjectData,
} from "@api/hooks/usePrefetchProjectData";
import { selectProjects } from "@src/store/projects/projects.selectors";
import { useShowPageBelowHeader } from "@core/header/useTranslucentHeader";
import { PageDtoVariant } from "@models/page/page-dto-variant.model";
import { isError } from "@utils/functions/isError";
import { ErrorResponseDto } from "@models/error-response-dto.model";
import { AxiosError } from "axios";
import { ErrorCard } from "@components/errorCard/ErrorCard";
import { getScrollBehavior } from "@utils/functions/getScrollBehavior";

export const Page = () => {
  const location = useLocation();
  const currentPath = location.pathname;
  const { loadPage } = usePagesApi();
  const prefetchProjectData = usePrefetchProjectData();

  const page = useGlobalStore(selectPage(currentPath));

  // Every path change starts a new request; only the response to the newest request is kept, so a slower
  // earlier one (also for the same path, e.g. A -> B -> A) can neither end loading nor overwrite the result.
  // `hadPage` tells whether a stored copy of the page could be shown while the request runs. `visit` stays the same
  // while the same path is requested again (`reloadPage`), so such a request is not counted as a new page view.
  const [request, setRequest] = useState({
    path: currentPath,
    id: 0,
    visit: 0,
    hadPage: isShowableStoredPage(page),
  });

  if (request.path !== currentPath) {
    setRequest({
      path: currentPath,
      id: request.id + 1,
      visit: request.id + 1,
      hadPage: isShowableStoredPage(page),
    });
  }

  // Settles the promise of `reloadPage` once the next request has an answer. Starting a request ends the one before,
  // so the next answer that arrives always belongs to the reload.
  const reloadWaiter = useRef<((isOpen: boolean) => void) | null>(null);

  // Requests the shown page again (after it was opened with its password); the locked view stays until then.
  // Resolves with whether the page arrived open, so the password form can be used again otherwise.
  const reloadPage = useCallback(
    (): Promise<boolean> =>
      new Promise((resolve) => {
        reloadWaiter.current?.(false);
        reloadWaiter.current = resolve;
        setRequest((current) => ({
          ...current,
          id: current.id + 1,
          hadPage: true,
        }));
      }),
    []
  );

  const requestId = request.id;
  const hadPage = request.hadPage;
  const [loadResult, setLoadResult] = useState<{
    requestId: number;
    response: PageDtoVariant | true | Error;
  } | null>(null);
  const loadResponse = loadResult?.response ?? null;
  const isLoading = loadResult?.requestId !== requestId;

  useEffect(() => {
    let isCurrent = true;

    const load = async () => {
      const response = await loadPage(currentPath);

      // A page shown for the first time waits for its project data, so sidebar and next performance card do
      // not push the content down when they arrive.
      if (
        isCurrent &&
        !hadPage &&
        response !== true &&
        !isError(response) &&
        response?.project_id
      ) {
        await prefetchProjectData(
          response.project_id,
          response.template?.name === "project"
        );
      }

      if (isCurrent) {
        setLoadResult({ requestId, response });

        const isOpen =
          response !== true && !isError(response) && response?.locked !== true;
        reloadWaiter.current?.(isOpen);
        reloadWaiter.current = null;
      }
    };

    load();

    return () => {
      isCurrent = false;
    };
  }, [currentPath, hadPage, loadPage, prefetchProjectData, requestId]);

  // The project data of a page shown for the first time is requested as soon as the project is known from the
  // path, without waiting for the page; the wait after the page answer then shares these requests.
  const projects = useGlobalStore(selectProjects);

  useEffect(() => {
    if (hadPage || !isLoading) {
      return;
    }

    const project = findProjectOfPath(projects, currentPath);

    if (!project) {
      return;
    }

    void prefetchProjectData(project.id, project.url === currentPath);
  }, [currentPath, hadPage, isLoading, prefetchProjectData, projects]);

  // useEffect(() => {
  //   console.log("page", { page });
  // }, [page]);

  const lastHash = useRef("");

  // listen to location change using useEffect with location as dependency
  // https://jasonwatmore.com/react-router-v6-listen-to-location-route-change-without-history-listen
  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (location.hash) {
      lastHash.current = location.hash.slice(1); // safe hash for further use after navigation
    }

    if (lastHash.current && document.getElementById(lastHash.current)) {
      setTimeout(() => {
        document
          .getElementById(lastHash.current)
          ?.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
        lastHash.current = "";
      }, 100);
    }
  }, [location, isLoading]);

  const matomo = useAppContext().matomoInstance;
  const visit = request.visit;
  const trackedVisit = useRef<number | null>(null);
  // Only the answer of this visit counts: a stored copy may be outdated, and a page without the field (older
  // backend or store) is not known to be public. Tracking sends URL and title to the tracker.
  const isPublicAnswer =
    !isLoading && !isError(loadResponse) && page?.is_public === true;

  useEffect(() => {
    if (!matomo || !isPublicAnswer || trackedVisit.current === visit) {
      return;
    }

    trackedVisit.current = visit;
    matomo.trackPageView();
  }, [isPublicAnswer, matomo, visit]);

  usePublicContentLinkTracking(isPublicAnswer);

  // Until the first content is complete, nothing of the page is shown (it may already be in the store).
  const isAwaitingContent = isLoading && !hadPage;
  const shownPage = isAwaitingContent ? undefined : page;

  const hasErrorAnswer = !isLoading && isError(loadResponse);

  // The project frame (header image, title, sidebar) belongs to the path, not to the page's answer: while the first
  // content of a project page loads, it stands with the logo in its content column, and an error answer for an
  // unknown address below the project path keeps it with the error card in that column. Only with the project's
  // details in the store, otherwise sidebar and header would arrive later and push the page around.
  const frameProjectId = useGlobalStore((state) => {
    if (!isAwaitingContent && !hasErrorAnswer) {
      return undefined;
    }

    const project = findProjectOfPath(state.projects, currentPath);

    return project && state.projectDetails?.[project.id]?.id
      ? project.id
      : undefined;
  });
  useShowPageBelowHeader(shownPage);

  const errorCard = isError(loadResponse) && (
    <ErrorCard errorResponse={loadResponse as AxiosError<ErrorResponseDto>} />
  );

  return (
    <Box
      className={`page template-${shownPage?.template?.name || "unknown"}${isAwaitingContent ? " is-awaiting-content" : ""}`}
      data-testid="page"
      sx={pageStyles}
    >
      {page?.id && <SeoHeaders page={page}></SeoHeaders>}

      <ProjectPage page={shownPage} awaitingProjectId={frameProjectId}>
        {isLoading && !shownPage?.id ? (
          <LogoLoader />
        ) : (
          <LoadingOverlay visible={isLoading} onlyProgress></LoadingOverlay>
        )}
        <PageContents page={shownPage} onUnlocked={reloadPage}></PageContents>
        {frameProjectId !== undefined && errorCard}
      </ProjectPage>

      {frameProjectId === undefined && errorCard}

      <Breadcrumbs items={shownPage?.breadcrumbs}></Breadcrumbs>
    </Box>
  );
};
