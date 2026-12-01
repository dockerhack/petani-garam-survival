// The heads-up display, drawn in the same flat shore colours as the world and
// sized to stay readable shrunk to a thumbnail: HARI n/7 big at top-left, the
// sun meter beside it, health and hunger bars, the inventory row, the debt
// progress bar, the HUJAN DATANG! banner, and Pak Haji's dawn phone card.
import { CYCLE, DEBT, FIELD, FONT, PALETTE, rupiah } from './config.js';
import { TOOL_RAKE, TOOL_TANGGUL, TOOL_TERPAL } from './input.js';
import { debtRemaining } from './trade.js';

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(255,247,224,0.94)';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = PALETTE.barBg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * (w - 6);
  if (fw > 4) {
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, fw, h - 6, (h - 6) / 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 10, y + h / 2 + 1);
}

/** Small canvas icons for the inventory row: basket, rice bowl, terpal, bamboo. */
function iconBasket(ctx, x, y) {
  ctx.fillStyle = '#b07a3f';
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 6); ctx.lineTo(x + 13, y - 6); ctx.lineTo(x + 9, y + 11); ctx.lineTo(x - 9, y + 11);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(x, y - 8, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 13, y - 6); ctx.lineTo(x + 13, y - 6); ctx.stroke();
}
function iconRice(ctx, x, y) {
  ctx.fillStyle = '#d64545';
  ctx.beginPath(); ctx.ellipse(x, y + 2, 14, 8, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(x, y - 2, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
}
function iconTerpal(ctx, x, y) {
  ctx.fillStyle = PALETTE.terpal;
  ctx.fillRect(x - 14, y - 9, 28, 17);
  ctx.strokeStyle = PALETTE.terpalDark; ctx.lineWidth = 2;
  ctx.strokeRect(x - 14, y - 9, 28, 17);
  ctx.beginPath(); ctx.moveTo(x - 14, y - 1); ctx.lineTo(x + 14, y - 1); ctx.stroke();
}
function iconBamboo(ctx, x, y) {
  ctx.strokeStyle = PALETTE.bamboo; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 10, y + 10); ctx.lineTo(x + 8, y - 11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 2, y + 11); ctx.lineTo(x + 13, y - 8); ctx.stroke();
  ctx.strokeStyle = '#8a7a33'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 4, y + 2); ctx.lineTo(x + 1, y + 1); ctx.stroke();
}

export function drawHud(ctx, state, prompt) {
  const k = state.keeper;
  // Day counter + sun meter + body meters, top-left, all inside one panel so
  // no bar ever floats over a pan's SIAP PANEN label.
  panel(ctx, 14, 10, 300, 192);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `900 40px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(state.day > CYCLE.days ? 'FAJAR 8' : state.phase === 'day' ? `HARI ${state.day}/${CYCLE.days}` : `MALAM ${state.day}`, 28, 54);
  // Sun meter: a little arc the sun travels, with the meter value as a bar.
  const arcX = 48, arcY = 108, arcR = 34;
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(arcX + arcR, arcY, arcR, Math.PI, 0); ctx.stroke();
  const dayFrac = state.phase === 'day' ? state.phaseT / CYCLE.daySeconds : 0;
  const ang = Math.PI * (1 - dayFrac);
  const sx = arcX + arcR + Math.cos(ang) * arcR, sy = arcY - Math.sin(ang) * arcR;
  ctx.fillStyle = state.phase === 'day' ? '#f6b73c' : '#8fa3c7';
  ctx.beginPath(); ctx.arc(sx, sy, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
  bar(ctx, 132, 84, 166, 24, state.sun, '#f6b73c', state.phase === 'day' ? 'MATAHARI' : 'MALAM');
  bar(ctx, 28, 130, 272, 26, k.health / 100, k.health < 30 ? PALETTE.red : PALETTE.green, `SEHAT ${Math.round(k.health)}`);
  bar(ctx, 28, 164, 272, 26, k.hunger / 100, k.hunger < 25 ? PALETTE.red : PALETTE.amber, `KENYANG ${Math.round(k.hunger)}`);

  // Debt progress + cash in hand, top-right.
  panel(ctx, FIELD.width - 414, 10, 400, 112);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 21px ${FONT}`;
  ctx.fillText(`UTANG ${rupiah(Math.min(state.earned, DEBT))} / ${rupiah(DEBT)}`, FIELD.width - 398, 40);
  bar(ctx, FIELD.width - 398, 50, 368, 26, state.earned / DEBT, state.earned >= DEBT ? PALETTE.green : '#2f6fd0',
    state.earned >= DEBT ? 'LUNAS — bertahan sampai fajar hari 8!' : `harga hari ini ${rupiah(state.price)}/keranjang`);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText(`Uang di tangan: ${rupiah(state.rupiah)}`, FIELD.width - 398, 104);

  // Inventory row, bottom-left.
  panel(ctx, 14, FIELD.height - 76, 470, 62);
  const items = [
    [iconBasket, state.inv.baskets, 'garam'],
    [iconRice, state.inv.rice, 'nasi'],
    [iconTerpal, state.inv.terpal, 'terpal'],
    [iconBamboo, state.inv.bamboo, 'bambu'],
  ];
  items.forEach(([draw, count, name], i) => {
    const x = 52 + i * 112, y = FIELD.height - 46;
    draw(ctx, x, y - 6);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `900 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`×${count}`, x + 20, y + 2);
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(name, x + 20, y + 20);
  });
  // Tool bar, bottom-centre: 1 rake, 2 terpal, 3 tanggul.
  const tools = [
    [TOOL_RAKE, '1 GARU', 'panen'],
    [TOOL_TERPAL, '2 TERPAL', 'tutup hujan'],
    [TOOL_TANGGUL, '3 TANGGUL', 'halangi babi'],
  ];
  tools.forEach(([tool, name, sub], i) => {
    const x = 500 + i * 150, y = FIELD.height - 76;
    ctx.fillStyle = state.tool === tool ? '#ffd97a' : 'rgba(255,247,224,0.94)';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = state.tool === tool ? 4 : 2;
    ctx.beginPath(); ctx.roundRect(x, y, 140, 62, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `900 19px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(name, x + 70, y + 27);
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(sub, x + 70, y + 48);
  });
  ctx.textAlign = 'left';

  // Context prompt + transient message, above the tool bar.
  const line = prompt || state.msg;
  if (line) {
    ctx.font = `700 20px ${FONT}`;
    const w = ctx.measureText(line).width + 36;
    const x = (FIELD.width - w) / 2, y = FIELD.height - 150;
    panel(ctx, x, y, w, 42, 'rgba(32,48,58,0.92)');
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(line, FIELD.width / 2, y + 28);
    ctx.textAlign = 'left';
  }

  // Rain warning banner while a cloud is still approaching (never over an ending).
  if (state.rainWarn && state.over === 0) {
    ctx.fillStyle = PALETTE.red;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    const w = 460, x = (FIELD.width - w) / 2;
    ctx.beginPath(); ctx.roundRect(x, 104, w, 52, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HUJAN DATANG! Tutup petak garam!', FIELD.width / 2, 140);
    ctx.textAlign = 'left';
  }

  // Pak Haji's dawn phone card.
  if (state.phoneT > 0 && state.over === 0) {
    const w = 620, h = 118, x = (FIELD.width - w) / 2, y = 168;
    panel(ctx, x, y, w, h, '#fff7e0');
    ctx.fillStyle = '#2f6fd0';
    ctx.beginPath(); ctx.roundRect(x, y, w, 36, 12); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 21px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('TELEPON FAJAR — Pak Haji Mahmud', FIELD.width / 2, y + 26);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 22px ${FONT}`;
    const left = Math.max(0, CYCLE.days - state.day + 1);
    ctx.fillText(`Harga garam hari ini ${rupiah(state.price)}/keranjang`, FIELD.width / 2, y + 68);
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText(left > 1 ? `Lelang tanah ${left} hari lagi. Utang ${rupiah(debtRemaining(state))} lagi.` : 'Besok fajar lelang! Jual semua garam hari ini!', FIELD.width / 2, y + 96);
    ctx.textAlign = 'left';
  }
}
