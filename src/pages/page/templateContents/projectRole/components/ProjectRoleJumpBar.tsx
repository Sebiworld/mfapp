import { Box } from "@mui/material";
import {
  FC,
  MouseEvent,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { getScrollBehavior } from "@utils/functions/getScrollBehavior";
import { parseHtml } from "@utils/functions/parseHtml";
import { RoleLayoutNode } from "../functions/buildRoleLayout";
import { getOverflowEdges } from "../functions/getOverflowEdges";
import { useIsStuck } from "../functions/useIsStuck";
import { ProjectRoleViewToggle } from "./ProjectRoleViewToggle";

interface ProjectRoleJumpBarProps {
  /** Sections of the first level in page order. */
  sections: RoleLayoutNode[];
  /** Controls shown right of the entries, before the cards/list switch (the season menu); only while the bar sticks. */
  actions?: ReactNode;
}

/** Gap between the bottom edge of the bar and the section that counts as the current one. */
const CURRENT_LINE_GAP = 24;

/**
 * Id of the element a section's entry jumps to.
 * @param section Section of the first level.
 * @returns The anchor id.
 */
const getAnchorId = (section: RoleLayoutNode): string =>
  `role-${section.role.id}`;

/**
 * Finds the section the visitor is reading: the last one whose top edge has passed the line below the bar.
 * Close to the end of the page the last section counts, even when it is too short to reach the line.
 * @param ids Anchor ids in page order.
 * @param line Viewport position of the line below the bar.
 * @returns Anchor id of the current section; the first one while none has reached the line.
 */
const findCurrentId = (ids: string[], line: number): string | undefined => {
  let current = ids[0];

  for (const id of ids) {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    if (top !== undefined && top <= line) {
      current = id;
    }
  }

  const root = document.documentElement;
  const isScrolled =
    window.scrollY > 0 && root.scrollHeight > window.innerHeight;
  if (
    isScrolled &&
    window.innerHeight + window.scrollY >= root.scrollHeight - 2
  ) {
    current = ids[ids.length - 1];
  }

  return current;
};

/**
 * Bar that stays below the app header while a role page scrolls: one entry per section of the first level, the
 * current one marked, and the switch between cards and list. A tap jumps to the section. Shown from two sections on.
 * @param props.sections Sections of the first level in page order.
 * @param props.actions Controls shown before the cards/list switch, while the bar sticks.
 */
export const ProjectRoleJumpBar: FC<ProjectRoleJumpBarProps> = ({
  sections,
  actions,
}) => {
  const { t } = useTranslation();
  const barRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [currentId, setCurrentId] = useState<string | undefined>(
    sections[0] ? getAnchorId(sections[0]) : undefined
  );

  const isStuck = useIsStuck(barRef);

  const idKey = sections.map(getAnchorId).join(",");

  useEffect(() => {
    const ids = idKey ? idKey.split(",") : [];
    if (!ids.length) {
      return;
    }

    let frame = 0;

    const update = () => {
      frame = 0;
      const bottom = barRef.current?.getBoundingClientRect().bottom ?? 0;
      setCurrentId(findCurrentId(ids, bottom + CURRENT_LINE_GAP));
    };

    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [idKey]);

  // With many entries the current one may sit outside the visible part of the bar: bring it in sideways only, the
  // page itself is not scrolled.
  useEffect(() => {
    const nav = navRef.current;
    const link = currentId
      ? nav?.querySelector<HTMLElement>(`a[href="#${currentId}"]`)
      : null;
    if (!nav || !link) {
      return;
    }

    const left = link.offsetLeft - nav.clientWidth / 2 + link.offsetWidth / 2;
    if (typeof nav.scrollTo === "function") {
      nav.scrollTo({
        left: Math.max(0, left),
        behavior: getScrollBehavior(),
      });
    }
  }, [currentId]);

  // Entries that lie out of sight are hinted at by a soft fade on that side of the entries.
  const [edges, setEdges] = useState({ hasStart: false, hasEnd: false });

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) {
      return;
    }

    const measure = () => {
      const next = getOverflowEdges(
        nav.scrollLeft,
        nav.clientWidth,
        nav.scrollWidth
      );
      setEdges((prev) =>
        prev.hasStart === next.hasStart && prev.hasEnd === next.hasEnd
          ? prev
          : next
      );
    };

    measure();
    nav.addEventListener("scroll", measure, { passive: true });

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(nav);
    }
    window.addEventListener("resize", measure);

    return () => {
      nav.removeEventListener("scroll", measure);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [idKey]);

  const handleJump = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, id: string) => {
      const target = document.getElementById(id);
      if (!target) {
        return;
      }

      event.preventDefault();
      setCurrentId(id);
      target.scrollIntoView({
        behavior: getScrollBehavior(),
        block: "start",
      });
    },
    []
  );

  if (sections.length < 2) {
    return null;
  }

  return (
    <Box
      ref={barRef}
      className={isStuck ? "role-jumpbar stuck" : "role-jumpbar"}
      data-testid="project-role-jumpbar"
    >
      <Box
        component="nav"
        ref={navRef}
        className={[
          "jumpbar-nav",
          edges.hasStart ? "fade-start" : "",
          edges.hasEnd ? "fade-end" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-label={t("role.jump_label")}
      >
        {sections.map((section) => {
          const id = getAnchorId(section);
          const isCurrent = id === currentId;

          return (
            <a
              key={id}
              href={`#${id}`}
              className={isCurrent ? "jumpbar-link current" : "jumpbar-link"}
              aria-current={isCurrent ? "location" : undefined}
              onClick={(event) => handleJump(event, id)}
            >
              {section.role.title ? parseHtml(section.role.title) : id}
            </a>
          );
        })}
      </Box>

      <Box className="jumpbar-actions">
        {isStuck && actions}
        <ProjectRoleViewToggle />
      </Box>
    </Box>
  );
};
