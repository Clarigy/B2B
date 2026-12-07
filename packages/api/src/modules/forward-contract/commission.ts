/*
  Comisión escalonada por recurrencia: cuantos más contratos liquidados tenga la misma
  pareja comprador–cultivador dentro de la plataforma, menor la comisión. Así salirse
  para ahorrarse la comisión compensa cada vez menos, y quedarse cada vez más.
*/
export type CommissionTier = { id: string; min_settled: number; rate: number }

// rate en porcentaje sobre el valor final liquidado. Ajustar aquí.
export const COMMISSION_TIERS: CommissionTier[] = [
  { id: "new", min_settled: 0, rate: 5 },
  { id: "recurring", min_settled: 3, rate: 4 },
  { id: "frequent", min_settled: 6, rate: 3 },
  { id: "partner", min_settled: 12, rate: 2 },
]

export const tierFor = (settledBetweenPair: number) => {
  const sorted = [...COMMISSION_TIERS].sort((a, b) => b.min_settled - a.min_settled)
  const tier = sorted.find((t) => settledBetweenPair >= t.min_settled) ?? COMMISSION_TIERS[0]
  const next = [...COMMISSION_TIERS]
    .sort((a, b) => a.min_settled - b.min_settled)
    .find((t) => t.min_settled > settledBetweenPair)
  return {
    tier: tier.id,
    rate: tier.rate,
    settled_together: settledBetweenPair,
    next_tier: next ? { tier: next.id, rate: next.rate, contracts_to_go: next.min_settled - settledBetweenPair } : null,
  }
}

export const commissionOn = (finalAmount: number, rate: number) => {
  const commission = Math.round((finalAmount * rate) / 100)
  return { commission_amount: commission, seller_payout: finalAmount - commission }
}
