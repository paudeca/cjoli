import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { reset } from "../../../__tests__/testUtils";
import GalleryPagination from "../GalleryPagination";

describe("GalleryPagination", () => {
  beforeEach(reset);

  it("shows the pages around the current one", () => {
    const onChange = vi.fn();
    render(<GalleryPagination page={5} pages={10} onChange={onChange} />);
    const buttons = screen.getAllByRole("button");
    buttons.forEach((b) => fireEvent.click(b));
    // first, previous, 3 pages, next, last
    expect(onChange.mock.calls.flat()).toEqual([0, 4, 4, 5, 6, 6, 9]);
  });

  it("is hidden with a single page", () => {
    render(<GalleryPagination page={0} pages={1} onChange={vi.fn()} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
