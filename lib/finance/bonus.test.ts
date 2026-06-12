import { describe, expect, it } from "vitest";

import { calculateBonusEligibility } from "./bonus";

describe("calculateBonusEligibility", () => {
  it("returns no eligibility when threshold is zero", () => {
    expect(
      calculateBonusEligibility({
        bonusAccumulator: 10_000_000,
        bonusThreshold: 0,
        bonusesGranted: 0,
      }),
    ).toEqual({
      bonusAccumulator: 10_000_000,
      bonusThreshold: 0,
      earnedBonuses: 0,
      bonusesGranted: 0,
      availableBonuses: 0,
      amountUntilNextBonus: 0,
    });
  });

  it("calculates available bonuses after subtracting granted bonuses", () => {
    expect(
      calculateBonusEligibility({
        bonusAccumulator: 12_500_000,
        bonusThreshold: 5_000_000,
        bonusesGranted: 1,
      }),
    ).toEqual({
      bonusAccumulator: 12_500_000,
      bonusThreshold: 5_000_000,
      earnedBonuses: 2,
      bonusesGranted: 1,
      availableBonuses: 1,
      amountUntilNextBonus: 2_500_000,
    });
  });
});
