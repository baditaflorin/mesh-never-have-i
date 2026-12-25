import { createMockRoom, linkMockRooms } from "@baditaflorin/mesh-common/testing";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { ballotsOf, cast } from "../../src/ballots";

describe("anonymous votes", () => {
  it("reach the other phone without the number of the phone that voted", () => {
    const a = createMockRoom({ peerId: "phone-a" });
    const b = createMockRoom({ peerId: "phone-b" });
    linkMockRooms(a, b);
    cast(a.doc, "x1", { promptId: "seed-0", guilty: true });
    cast(a.doc, "x2", { promptId: "seed-1", guilty: false });

    expect([...ballotsOf(b.doc).values()]).toEqual([
      { promptId: "seed-0", guilty: true },
      { promptId: "seed-1", guilty: false },
    ]);
    const writers = Y.decodeStateVector(Y.encodeStateVector(b.doc));
    expect(writers.size).toBe(2);
    expect(writers.has(a.doc.clientID)).toBe(false);
  });

  it("can be changed, and the last answer counts on both phones", () => {
    const a = createMockRoom();
    const b = createMockRoom();
    linkMockRooms(a, b);
    for (const guilty of [true, false, true, false])
      cast(a.doc, "x1", { promptId: "seed-0", guilty });
    expect([...ballotsOf(a.doc).values()]).toEqual([{ promptId: "seed-0", guilty: false }]);
    expect([...ballotsOf(b.doc).values()]).toEqual([{ promptId: "seed-0", guilty: false }]);
  });
});
