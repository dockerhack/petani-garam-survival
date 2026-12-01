// Building with what the shore provides: a tarpaulin (terpal) cover keeps night
// rain off a pan's salt, and a bamboo dike (tanggul) on the scrub side keeps
// boars out until they gnaw through it. Covers come back off for reuse; dikes
// are repaired with a single bamboo pole.
import { BUILD } from './config.js';

/** Cover a pan with a tarpaulin, or take its cover back off. Returns a message. */
export function toggleCover(state, pan) {
  if (pan.covered) {
    pan.covered = false;
    state.inv.terpal += 1;
    state.events |= 1024;
    return 'Terpal dibuka lagi.';
  }
  if (state.inv.terpal <= 0) return 'Terpal habis! Lepas terpal dari petak lain.';
  pan.covered = true;
  state.inv.terpal -= 1;
  state.stats.covers += 1;
  state.events |= 1024;
  return 'Petak ditutup terpal — hujan tidak bisa melarutkan garamnya.';
}

/** A pan's dike condition: 'belum' (none), 'rusak' (gnawed), or 'kuat' (sound). */
export function dikeStatus(pan) {
  if (pan.dikeHp <= 0) return 'belum';
  return pan.dikeHp >= BUILD.dikeHp ? 'kuat' : 'rusak';
}

/** Raise a dike on a pan, or repair a gnawed one. Returns a message. */
export function buildDike(state, pan) {
  if (pan.dikeHp >= BUILD.dikeHp) return 'Tanggul petak ini masih kuat.';
  if (pan.dikeHp > 0) {
    if (state.inv.bamboo < BUILD.dikeRepairBamboo) return 'Bambu habis untuk perbaikan.';
    state.inv.bamboo -= BUILD.dikeRepairBamboo;
    pan.dikeHp = BUILD.dikeHp;
    state.events |= 1024;
    return 'Tanggul diperbaiki.';
  }
  if (state.inv.bamboo < BUILD.dikeBamboo) return 'Bambu tidak cukup (perlu 2).';
  state.inv.bamboo -= BUILD.dikeBamboo;
  pan.dikeHp = BUILD.dikeHp;
  state.stats.dikes += 1;
  state.events |= 1024;
  return 'Tanggul bambu berdiri — babi tidak bisa masuk petak ini.';
}
