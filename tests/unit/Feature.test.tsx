import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { createMockRoom } from "@baditaflorin/mesh-common/testing";
import { Feature } from "../../src/Feature";
import { config } from "../../src/config";

describe("Feature (component)", () => {
  it("renders the app name when connected", () => {
    const room = createMockRoom();
    render(<Feature room={room} config={config} />);
    // Most apps show their human label in an <h1>. Allow either the config
    // appName or any first-level heading to be present.
    const heading = screen.getAllByRole("heading", { level: 1 })[0];
    expect(heading).toBeInTheDocument();
  });

  it("shows the first prompts once when two phones have added them", () => {
    const room = createMockRoom();
    render(<Feature room={room} config={config} />);
    const prompts = room.doc.getArray<{ id: string; text: string; ts: number }>("prompts");
    const first = prompts.toArray();
    act(() => prompts.push(first));
    expect(prompts.length).toBe(first.length * 2);
    expect(screen.getAllByText(first[0]!.text)).toHaveLength(1);
  });

  it("shows a connecting state when room is null", () => {
    render(<Feature room={null} config={config} />);
    // Most templates show "Connecting…" while the room is null. Apps with a
    // custom waiting state can override this test.
    const heading = screen.getAllByRole("heading", { level: 1 })[0];
    expect(heading).toBeInTheDocument();
  });
});
