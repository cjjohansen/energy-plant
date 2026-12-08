// Created by kairos-factory from strandvig.kairos.yml (slice EngineerPlantOverview). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { PlantsForEngineerRow } from "./contract";
import { groupPlantsForEngineer, orderPlantsForEngineer } from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const plantsForEngineerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as PlantsForEngineerRow[];

describe("EngineerPlantOverview presentation", () => {
  it("keeps the order the server sent the PlantsForEngineer rows in", () => {
    expect(orderPlantsForEngineer(plantsForEngineerRows)).toEqual(plantsForEngineerRows);
  });

  it("puts the PlantsForEngineer rows in one group with no heading", () => {
    expect(groupPlantsForEngineer(plantsForEngineerRows)).toEqual([{ key: "", rows: plantsForEngineerRows }]);
    expect(groupPlantsForEngineer([])).toEqual([]);
  });
});
