import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MAX_QUERY_LENGTH } from "../search/searchCompanies";
import { SearchDock } from "./SearchDock";

const baseProps = {
  isReady: true,
  onQueryChange: vi.fn(),
  onSubmit: vi.fn(),
  onClear: vi.fn(),
};

describe("SearchDock", () => {
  it("keeps the character counter quiet for ordinary queries", () => {
    render(<SearchDock {...baseProps} query="Kaveriya Trading" />);

    expect(screen.queryByText(/\/256$/)).not.toBeInTheDocument();
    expect(document.querySelector(".search-dock__symbol svg")).toBeTruthy();
    expect(screen.getByRole("searchbox")).toHaveAttribute(
      "spellcheck",
      "false",
    );
  });

  it("shows the counter when the query approaches the input limit", () => {
    render(
      <SearchDock
        {...baseProps}
        query={"x".repeat(Math.ceil(MAX_QUERY_LENGTH * 0.8))}
      />,
    );

    expect(
      screen.getByText(
        `${Math.ceil(MAX_QUERY_LENGTH * 0.8)}/${MAX_QUERY_LENGTH}`,
      ),
    ).toBeInTheDocument();
  });
});
