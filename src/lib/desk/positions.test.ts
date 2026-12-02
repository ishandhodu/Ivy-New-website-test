import { describe, expect, it } from "vitest";

import { moveCard, positionBetween } from "./positions";

describe("kanban positions (ADR-0050)", () => {
  it("takes the midpoint, or steps past the ends", () => {
    expect(positionBetween()).toBe(0);
    expect(positionBetween(undefined, 500)).toBe(-500);
    expect(positionBetween(500)).toBe(1500);
    expect(positionBetween(0, 1000)).toBe(500);
    expect(positionBetween(4, 5)).toBe(5);
  });

  it("moves a card into a column at an index", () => {
    const col = [
      { id: "a", position: 0 },
      { id: "b", position: 1000 },
    ];
    const first = moveCard(col, { id: "x", position: 99 }, 0);
    expect(first.list.map((c) => c.id)).toEqual(["x", "a", "b"]);
    expect(first.position).toBe(-1000);
    const middle = moveCard(col, { id: "x", position: 99 }, 1);
    expect(middle.position).toBe(500);
    const reorder = moveCard(col, { id: "a", position: 0 }, 5);
    expect(reorder.list.map((c) => c.id)).toEqual(["b", "a"]);
    expect(reorder.position).toBe(2000);
  });
});
