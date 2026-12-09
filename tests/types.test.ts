import { describe, expect, expectTypeOf, it } from "vite-plus/test";
import { filterAndFlatMap, filterAndMap, flatMapAndFilter, mapAndFilter } from "../src/index.ts";

interface Item {
  id: number;
  name: string | null;
}

type Status = "clear" | "partial" | "blocked";

const mutableItems: Item[] = [
  { id: 1, name: "a" },
  { id: 2, name: null },
];
const readonlyItems: readonly Item[] = mutableItems;
const statuses = ["clear", "partial", "blocked"] as const;
const entries: readonly (readonly [string, number])[] = [
  ["a", 1],
  ["b", 2],
];

describe("Input array types", () => {
  it("accepts mutable arrays", () => {
    const filtered = filterAndMap(
      mutableItems,
      (item) => item.id > 1,
      (item) => item.id,
    );
    expectTypeOf(filtered).toEqualTypeOf<number[]>();
    expect(filtered).toStrictEqual([2]);

    const mapped = mapAndFilter(
      mutableItems,
      (item) => item.id,
      (id) => id > 1,
    );
    expectTypeOf(mapped).toEqualTypeOf<number[]>();
    expect(mapped).toStrictEqual([2]);
  });

  it("accepts readonly arrays", () => {
    const filtered = filterAndMap(
      readonlyItems,
      (item) => item.id > 1,
      (item) => item.id,
    );
    expectTypeOf(filtered).toEqualTypeOf<number[]>();
    expect(filtered).toStrictEqual([2]);

    const mapped = mapAndFilter(
      readonlyItems,
      (item) => item.id * 10,
      (id) => id > 10,
    );
    expectTypeOf(mapped).toEqualTypeOf<number[]>();
    expect(mapped).toStrictEqual([20]);

    const flattened = filterAndFlatMap(
      readonlyItems,
      (item) => item.id > 1,
      (item) => [item.id, item.id],
    );
    expectTypeOf(flattened).toEqualTypeOf<number[]>();
    expect(flattened).toStrictEqual([2, 2]);

    const flatFiltered = flatMapAndFilter(
      readonlyItems,
      (item) => [item.id],
      (id) => id > 1,
    );
    expectTypeOf(flatFiltered).toEqualTypeOf<number[]>();
    expect(flatFiltered).toStrictEqual([2]);
  });

  it("accepts `as const` tuples", () => {
    const filtered = filterAndMap(
      statuses,
      (status) => status !== "blocked",
      (status) => status.toUpperCase(),
    );
    expectTypeOf(filtered).toEqualTypeOf<string[]>();
    expect(filtered).toStrictEqual(["CLEAR", "PARTIAL"]);

    const mapped = mapAndFilter(
      statuses,
      (status) => status,
      (status) => status.length > 5,
    );
    expectTypeOf(mapped).toEqualTypeOf<Status[]>();
    expect(mapped).toStrictEqual(["partial", "blocked"]);
  });

  it("accepts readonly arrays of readonly tuples", () => {
    const keys = filterAndMap(
      entries,
      ([, value]) => value > 1,
      ([key]) => key,
    );
    expectTypeOf(keys).toEqualTypeOf<string[]>();
    expect(keys).toStrictEqual(["b"]);
  });
});

describe("Flat map output types", () => {
  it("filterAndFlatMap accepts a readonly array returned by mapFn", () => {
    const result = filterAndFlatMap(
      readonlyItems,
      (item) => item.id === 1,
      () => statuses,
    );
    expectTypeOf(result).toEqualTypeOf<Status[]>();
    expect(result).toStrictEqual(["clear", "partial", "blocked"]);
  });

  it("flatMapAndFilter accepts a readonly array returned by mapFn", () => {
    const result = flatMapAndFilter(
      entries,
      ([key, value]) => [key, value] as const,
      (value) => typeof value === "number",
    );
    expectTypeOf(result).toEqualTypeOf<(string | number)[]>();
    expect(result).toStrictEqual([1, 2]);
  });
});

describe("Result types", () => {
  it("returns a mutable array that can be assigned to a readonly one", () => {
    const result: readonly number[] = mapAndFilter(
      readonlyItems,
      (item) => item.id,
      (id) => id > 0,
    );
    expect(result).toStrictEqual([1, 2]);
  });

  it("does not narrow the result, even with predicates TS infers as type guards", () => {
    const result = mapAndFilter(
      readonlyItems,
      (item) => item.name,
      (name) => name !== null,
    );
    expectTypeOf(result).toEqualTypeOf<(string | null)[]>();
    expect(result).toStrictEqual(["a"]);
  });
});
