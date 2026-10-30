import type { Team } from './types';

export const BASE_ELO = 1000;
export const K = 32;

/**
 * Elo margin-based (identique à validate_game côté SQL).
 * Elo d'équipe = moyenne des 2 joueurs.
 * Bonus d'écart : écart/objectif, pondéré par la surprise du résultat — ×1 à égalité d'Elo,
 * moins pour un favori qui gagne large (c'était attendu), plus pour un outsider.
 * K effectif = 32 × (1 + bonus), borné entre ×1 (serré) et ×2 (raclée).
 * Les 2 partenaires prennent le delta de leur équipe.
 */
export function eloDeltas(
  ra: number, rb: number, winner: Team, scoreA: number, scoreB: number, target: number,
): { A: number; B: number } {
  const ea = 1 / (1 + Math.pow(10, (rb - ra) / 400));
  // écart vu du vainqueur : 0 s'il gagne aux croix en étant derrière au score
  const gap = Math.max(0, winner === 'A' ? scoreA - scoreB : scoreB - scoreA);
  const frac = Math.max(0, Math.min(1, target > 0 ? gap / target : 0));
  const sa = winner === 'A' ? 1 : 0;
  const ew = sa === 1 ? ea : 1 - ea; // score attendu du vainqueur (0.5 = égalité)
  const keff = K * Math.min(2, 1 + frac * 2 * (1 - ew));
  // arrondi "loin de zéro", comme round() de Postgres
  const pgRound = (x: number) => Math.sign(x) * Math.round(Math.abs(x));
  return { A: pgRound(keff * (sa - ea)), B: pgRound(keff * ((1 - sa) - (1 - ea))) };
}
