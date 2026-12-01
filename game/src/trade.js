// Pak Haji Mahmud buys the salt. Every dawn he phones the hut with the day's
// price per basket and the days left to the land auction; the seven prices are
// dealt from the run's seed at the start, so holding baskets for a better day
// is a real gamble against rain, boars and an empty rice pot.
import { CYCLE, DEBT, PRICE, RICE_COST } from './config.js';

/** Deal the seven dawn prices from the run's random stream. */
export function dealPrices(random) {
  const prices = [];
  const span = Math.floor((PRICE.max - PRICE.min) / PRICE.step);
  for (let day = 0; day < CYCLE.days; day++) {
    prices.push(PRICE.min + Math.floor(random() * (span + 1)) * PRICE.step);
  }
  return prices;
}

/** Sell every basket in hand at today's price. Returns rupiah gained (0 = nothing sold). */
export function sellAll(state) {
  if (state.inv.baskets <= 0) return 0;
  const gained = state.inv.baskets * state.price;
  state.inv.baskets = 0;
  state.rupiah += gained;
  state.earned += gained;
  state.stats.sales += 1;
  state.events |= 4;
  return gained;
}

/** Buy one portion of rice at the hut store. Returns true when the sale went through. */
export function buyRice(state) {
  if (state.rupiah < RICE_COST) return false;
  state.rupiah -= RICE_COST;
  state.inv.rice += 1;
  state.events |= 4;
  return true;
}

/** Days of selling left, counting today (the phone card's countdown). */
export function daysToAuction(state) {
  return Math.max(0, CYCLE.days - state.day + 1);
}

/** The debt is covered once salt sales alone reach the auction price. */
export function debtPaid(state) {
  return state.earned >= DEBT;
}

/** Rupiah of debt still to earn (0 once paid) — the phone card's countdown figure. */
export function debtRemaining(state) {
  return Math.max(0, DEBT - state.earned);
}
