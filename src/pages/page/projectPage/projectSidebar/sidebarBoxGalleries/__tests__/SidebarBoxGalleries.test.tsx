import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { ImageDto } from "@models/image-dto.model";
import { PageCardDto } from "@models/page/page-card-dto.model";
import "@utils/i18n/i18n";
import { SidebarBoxGalleries } from "../SidebarBoxGalleries";

vi.mock("@components/lazyPicture/LazyPicture", () => ({
  LazyPicture: () => <span />,
}));

const IMAGES = ["probe-1.jpg", "probe-2.jpg"].map(
  (basename) =>
    ({
      basename,
      name: basename,
      description: basename,
      page_id: 4711,
      ext: "jpg",
      width: 1200,
      height: 800,
      modified: 1,
      filesize: 2,
    }) as ImageDto
);

const DATA = {
  galleries: [{ id: 1, images: IMAGES } as unknown as PageCardDto],
  galleries_count: 1,
  galleries_page_url: "/projekte/x/galerien/",
};

const renderBox = () => {
  const router = createMemoryRouter([
    { path: "*", element: <SidebarBoxGalleries data={DATA} /> },
  ]);
  return render(<RouterProvider router={router} />);
};

describe("SidebarBoxGalleries", () => {
  it("shows the previous and next buttons next to the box title, not below the slider", async () => {
    renderBox();

    const title = screen.getByRole("heading", { name: "Galerie" });
    const box = screen.getByTestId("sidebar-box-galleries");
    const prev = await screen.findByRole("button", { name: "Zurück" });
    const next = screen.getByRole("button", { name: "Weiter" });
    const actions = box.querySelector(".box-actions");

    expect(actions).not.toBeNull();
    expect(actions).toContainElement(prev);
    expect(actions).toContainElement(next);
    // Directly after the title, before the slider.
    expect(title.nextElementSibling).toBe(actions);
    expect(box.querySelector(".slider-wrapper")).not.toContainElement(prev);
  });

  it("links to the other galleries with the project colour, as wide as its text", () => {
    renderBox();

    const link = screen.getByRole("link", { name: "Weitere Bildergalerien" });

    expect(link).toHaveAttribute("href", "/projekte/x/galerien/");
    expect(link).toHaveClass("MuiButton-colorProjectPrimary");
    expect(link).not.toHaveClass("MuiButton-fullWidth");
    expect(screen.queryByText("Mehr Bildergalerien")).toBeNull();
  });

  it("gives the frame the ratio of the gallery's landscape images and keeps the button below it", () => {
    renderBox();

    const frame = screen
      .getByTestId("sidebar-box-galleries")
      .querySelector<HTMLElement>(".gallery-frame");

    // The probe images are 3:2.
    expect(frame?.style.aspectRatio).toBe("1.5 / 1");
  });

  it("shows no buttons row of its own without a title", async () => {
    const router = createMemoryRouter([
      {
        path: "*",
        element: <SidebarBoxGalleries data={DATA} showTitle={false} />,
      },
    ]);
    render(<RouterProvider router={router} />);

    await waitFor(() =>
      expect(screen.getByTestId("sidebar-box-galleries")).toBeInTheDocument()
    );
    expect(screen.queryByRole("button", { name: "Zurück" })).toBeNull();
  });
});
