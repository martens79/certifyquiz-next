import { formatMoney } from "@/lib/admin-sales";

export type NewYearAnalytics = {
  enrollments: number; paid: number; promotionalRevenueMinor: number; refundedMinor: number; potentialMrrMinor: number; effectiveMrrMinor: number;
  christmasToNewYear: number; renewed: number; cancelled: number; asOfSec: number; note?: string;
};
export function newYearCells(d: NewYearAnalytics): [string, string | number][] {
  return [
    ["Adesioni", d.enrollments], ["Pagate", d.paid], ["Ricavo promozionale", formatMoney(d.promotionalRevenueMinor)], ["Rimborsato", formatMoney(d.refundedMinor)],
    ["MRR potenziale", formatMoney(d.potentialMrrMinor)], ["MRR effettivo", formatMoney(d.effectiveMrrMinor)], ["Da Christmas a New Year", d.christmasToNewYear],
    ["Rinnovate", d.renewed], ["Disdette", d.cancelled],
  ];
}
