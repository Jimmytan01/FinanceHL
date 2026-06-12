export interface BonusEligibilityInput {
  bonusAccumulator: number;
  bonusThreshold: number;
  bonusesGranted: number;
}

export interface BonusEligibility {
  bonusAccumulator: number;
  bonusThreshold: number;
  earnedBonuses: number;
  bonusesGranted: number;
  availableBonuses: number;
  amountUntilNextBonus: number;
}

export function calculateBonusEligibility(
  input: BonusEligibilityInput,
): BonusEligibility {
  if (input.bonusThreshold <= 0) {
    return {
      bonusAccumulator: input.bonusAccumulator,
      bonusThreshold: input.bonusThreshold,
      earnedBonuses: 0,
      bonusesGranted: input.bonusesGranted,
      availableBonuses: 0,
      amountUntilNextBonus: 0,
    };
  }

  const earnedBonuses = Math.floor(
    input.bonusAccumulator / input.bonusThreshold,
  );
  const availableBonuses = Math.max(earnedBonuses - input.bonusesGranted, 0);
  const progressIntoCurrentThreshold =
    input.bonusAccumulator % input.bonusThreshold;

  return {
    bonusAccumulator: input.bonusAccumulator,
    bonusThreshold: input.bonusThreshold,
    earnedBonuses,
    bonusesGranted: input.bonusesGranted,
    availableBonuses,
    amountUntilNextBonus:
      progressIntoCurrentThreshold === 0
        ? 0
        : input.bonusThreshold - progressIntoCurrentThreshold,
  };
}
