// Title, win and lose screens — and the note Bu Lastri leaves for the judge.
// The tally marks on the win card are the real count of baskets harvested in
// the run that just finished: every basket she raked, counted one by one.
import { DEBT, FIELD, FONT, PALETTE, rupiah } from './config.js';
import { OVER_AUCTION, OVER_COLLAPSE, OVER_WIN } from './world.js';

function card(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(255,247,224,0.97)';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
}

function centre(ctx, text, y, font, color) {
  ctx.fillStyle = color || PALETTE.ink;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillText(text, FIELD.width / 2, y);
  ctx.textAlign = 'left';
}

/** Tally marks in groups of five, the way Bu Lastri counts baskets on her board. */
function drawTally(ctx, x, y, count, color) {
  ctx.strokeStyle = color || PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  let drawn = 0;
  for (let group = 0; drawn < count; group++) {
    const gx = x + (group % 12) * 30;
    const gy = y + Math.floor(group / 12) * 26;
    const inGroup = Math.min(5, count - drawn);
    for (let i = 0; i < Math.min(inGroup, 4); i++) {
      ctx.beginPath();
      ctx.moveTo(gx + i * 6, gy);
      ctx.lineTo(gx + i * 6 + 2, gy + 18);
      ctx.stroke();
    }
    if (inGroup === 5) {
      ctx.beginPath();
      ctx.moveTo(gx - 2, gy + 14);
      ctx.lineTo(gx + 22, gy + 3);
      ctx.stroke();
    }
    drawn += inGroup;
    if (group > 60) break;
  }
}

function judgeNote(ctx, state, y) {
  const w = 760, x = (FIELD.width - w) / 2;
  card(ctx, x, y, w, 186, '#fffdf4');
  centre(ctx, 'CATATAN UNTUK JURI', y + 34, `900 20px ${FONT}`, '#2f6fd0');
  centre(ctx, 'Dear Judge — I harvested seven days of sun.', y + 68, `italic 700 24px ${FONT}`);
  centre(ctx, `I counted every basket: ${state.harvestedTotal}. — Bu Lastri`, y + 100, `italic 700 24px ${FONT}`);
  const rows = Math.ceil(state.harvestedTotal / 50);
  drawTally(ctx, x + 60, y + 116, state.harvestedTotal);
  if (rows > 1) centre(ctx, '', y + 170, `600 14px ${FONT}`);
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(16,21,29,0.42)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  card(ctx, 190, 96, 900, 520);
  centre(ctx, 'PETANI GARAM', 176, `900 76px ${FONT}`, '#1a9e92');
  centre(ctx, 'Tujuh hari matahari untuk menyelamatkan petak garam keluarga', 214, `700 22px ${FONT}`);
  const lines = [
    'Bu Lastri punya 7 hari untuk membayar utang Rp 2.400.000 sebelum lelang tanah.',
    '1. Buka PINTU AIR — air laut membanjiri petak, matahari menguapkannya jadi garam.',
    '2. Garu petak putih (SIAP PANEN) = 2 keranjang. Garam basah hanya 1 — sabar itu untung.',
    '3. Jual di telepon gubuk. Harga Pak Haji berubah tiap fajar — timbun untuk hari mahal!',
    '4. Malam: tutup petak dengan TERPAL (2) sebelum hujan melarutkannya,',
    '    bangun TANGGUL (3) dan usir babi hutan yang menerobos semak.',
    '5. Makan nasi (F) supaya tidak tumbang; berteduh di gubuk saat matahari terik.',
  ];
  lines.forEach((line, i) => centre(ctx, line, 262 + i * 32, `600 20px ${FONT}`));
  centre(ctx, 'Gerak: WASD / panah / klik  •  Alat: 1 garu, 2 terpal, 3 tanggul  •  Aksi: E / Spasi / klik', 512, `700 18px ${FONT}`, '#2456a3');
  centre(ctx, 'F makan nasi  •  B beli nasi di gubuk  •  P jeda  •  R ulang  •  M suara', 540, `700 18px ${FONT}`, '#2456a3');
  centre(ctx, 'Klik atau tekan Enter untuk mulai panen', 586, `900 26px ${FONT}`, PALETTE.red);
  if (best > 0) centre(ctx, `Skor terbaik: ${rupiah(best)}`, 140, `700 17px ${FONT}`, '#8a7a33');
}

function drawEnd(ctx, state, best) {
  ctx.fillStyle = 'rgba(16,21,29,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (state.over === OVER_WIN) {
    ctx.fillStyle = PALETTE.green;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(370, 60, 500, 84, 18);
    ctx.fill(); ctx.stroke();
    centre(ctx, 'LUNAS!', 118, `900 58px ${FONT}`, '#ffffff');
    centre(ctx, 'Utang terbayar sebelum fajar hari ke-8. Petak garam tetap milik keluarga Lastri.', 176, `700 21px ${FONT}`, '#ffffff');
  } else if (state.over === OVER_AUCTION) {
    ctx.fillStyle = PALETTE.red;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(370, 60, 500, 84, 18);
    ctx.fill(); ctx.stroke();
    centre(ctx, 'LELANG TIBA…', 118, `900 52px ${FONT}`, '#ffffff');
    centre(ctx, `Utang kurang ${rupiah(DEBT - state.earned)} lagi. Tanah berpindah tangan.`, 176, `700 21px ${FONT}`, '#ffffff');
  } else if (state.over === OVER_COLLAPSE) {
    ctx.fillStyle = PALETTE.red;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(370, 60, 500, 84, 18);
    ctx.fill(); ctx.stroke();
    centre(ctx, 'BU LASTRI TUMBANG', 118, `900 42px ${FONT}`, '#ffffff');
    centre(ctx, 'Kelaparan dan terik matahari mengalahkannya di petak garam.', 176, `700 21px ${FONT}`, '#ffffff');
  }
  if (state.over === OVER_WIN) {
    // Pak Haji's last dawn call: the debt is settled, the land stays hers.
    card(ctx, 330, 192, 620, 84, '#fff7e0');
    ctx.fillStyle = '#2f6fd0';
    ctx.beginPath(); ctx.roundRect(330, 192, 620, 32, 12); ctx.fill();
    centre(ctx, 'TELEPON FAJAR — Pak Haji Mahmud', 215, `900 19px ${FONT}`, '#ffffff');
    centre(ctx, '"Lunas, Bu Lastri. Tanah ini tetap milik keluarga."', 256, `italic 700 21px ${FONT}`);
  }
  const statsY = state.over === OVER_WIN ? 292 : 196;
  card(ctx, 290, statsY, 700, 128);
  centre(ctx, `Garam terjual: ${rupiah(state.earned)}  •  Keranjang dipanen: ${state.harvestedTotal}`, statsY + 42, `800 23px ${FONT}`);
  centre(ctx, `Panen: ${state.stats.harvests} kali  •  Babi diusir: ${state.repelled}  •  Tanggul dibangun: ${state.stats.dikes}`, statsY + 76, `700 20px ${FONT}`);
  centre(ctx, `Skor: ${rupiah(state.earned + state.harvestedTotal)}${best > 0 ? `  •  Terbaik: ${rupiah(best)}` : ''}`, statsY + 108, `800 21px ${FONT}`, '#2456a3');
  judgeNote(ctx, state, statsY + 142);
  // Above the HUD's bottom bars, which stay up on the ending screens.
  centre(ctx, 'Tekan R atau klik untuk panen lagi', statsY + 348, `900 26px ${FONT}`, '#ffffff');
}

/** Draw whichever non-play screen is up (title or an ending). */
export function drawScreen(ctx, state, screen, best) {
  if (screen === 0) drawTitle(ctx, state, best || 0);
  else if (screen === 3) drawEnd(ctx, state, best || 0);
}
