import { easeInOut, easeOut, lerp, seg } from "@/lib/scenes/timeline";
import type { SceneFactory } from "./types";

/**
 * Escena 02 · WhatsApp que atiende y organiza: mensajes que llegan de todo el
 * país → un asistente responde solo → cada solicitud cae en un tablero → un
 * caso pasa a una persona. Dibujada en canvas (muchos elementos en movimiento).
 * La clínica y los nombres son ficticios.
 */

const W = 800;
const H = 520;
const WA = "#25d366";
const ALERT = "#ff6b5a";
const CARD_BG = "#1b1b19";
const CARD_HL = "#262620";
const EDGE = "#2f2e2a";

function rnd(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const HUB0: [number, number] = [400, 262];
const HUB1_X = 150;
const CITY: Record<number, string> = { 0: "Bogotá", 2: "Medellín", 4: "Pasto", 6: "Cali", 8: "Barranquilla" };
const COLS = [
  [360, "NUEVAS"],
  [505, "EN REVISIÓN"],
  [650, "LISTAS"],
] as const;
const NAMES = ["Marta G.", "Luis P.", "Ana R.", "Jorge M.", "Paula T.", "Camilo S.", "Sofía V.", "Andrés L.", "Diana C.", "Óscar F."];
const CARD_COL = [0, 1, 2, 2, 0, 1, 2, 0, 2, 1];
const CHAT = [
  ["b", "Hola, soy el asistente de la clínica. ¿Cuál es tu nombre?"],
  ["u", "Marta Gómez"],
  ["b", "Envíame una foto de tu orden médica"],
  ["u", "📎 orden.jpg"],
  ["b", "Listo, Marta. Tu turno es el #128"],
] as const;

/** Niveles de brillo del fondo de puntos: agrupar en pocos `fill()` lo abarata. */
const DOT_LEVELS = 6;

const createWhatsappScene: SceneFactory = (root, env) => {
  const { fonts, colors } = env;
  const big = env.compact ? 1.4 : 1;
  const font = (weight: number, size: number, family: string) => `${weight} ${size}px ${family}`;

  const cv = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr;
  cv.height = H * dpr;
  Object.assign(cv.style, { position: "absolute", inset: "0", width: `${W}px`, height: `${H}px` });
  root.appendChild(cv);
  const x = cv.getContext("2d")!;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);

  const r = rnd(11);
  const CL = Array.from({ length: 10 }, (_, i) => ({ a: -Math.PI / 2 + i * ((Math.PI * 2) / 10) + (r() - 0.5) * 0.3, d: 165 + r() * 55 }));
  const POS = CL.map((c) => [HUB0[0] + Math.cos(c.a) * c.d * 1.25, HUB0[1] + Math.sin(c.a) * c.d * 0.95] as const);
  const MSG = Array.from({ length: 22 }, (_, k) => ({ c: k % 10, t0: 0.02 + k * 0.0105, d: 0.05 }));
  const REP = MSG.map((m, k) => ({ c: m.c, t0: 0.3 + k * 0.0085, d: 0.05 }));
  const rowOf = [0, 0, 0];
  const CARDS = NAMES.map((n, k) => ({ n, col: CARD_COL[k], row: rowOf[CARD_COL[k]]++, t0: 0.57 + k * 0.019, d: 0.05, id: 128 + k }));
  const DOTS: [number, number, number][] = [];
  for (let yy = 13; yy < H; yy += 26) for (let xx = 13; xx < W; xx += 26) DOTS.push([xx, yy, Math.hypot(xx - 400, yy - 262) * 0.03]);
  const buckets: [number, number][][] = Array.from({ length: DOT_LEVELS }, () => []);

  function bubble(tx: number, ty: number, w: number, txt: string, mine: boolean, a: number) {
    x.globalAlpha = a;
    x.fillStyle = mine ? colors.signal : "#1f1f1c";
    x.strokeStyle = EDGE;
    x.beginPath();
    x.roundRect(tx, ty, w, 26, 9);
    x.fill();
    if (!mine) x.stroke();
    x.fillStyle = mine ? colors.paper : colors.ink;
    x.font = font(500, 10.5, fonts.display);
    x.fillText(txt, tx + 10, ty + 17);
  }

  function card(cx: number, cy: number, c: (typeof CARDS)[number], a: number, hl: boolean) {
    x.globalAlpha = a;
    x.fillStyle = hl ? CARD_HL : CARD_BG;
    x.strokeStyle = hl ? colors.signal : EDGE;
    x.lineWidth = 1;
    x.beginPath();
    x.roundRect(cx, cy, 125, 32, 6);
    x.fill();
    x.stroke();
    x.fillStyle = colors.signal;
    x.font = font(500, 9, fonts.mono);
    x.fillText(`#${c.id}`, cx + 8, cy + 13);
    x.fillStyle = colors.ink;
    x.font = font(600, env.compact ? 12 : 10.5, fonts.display);
    x.fillText(c.n, cx + 8, cy + 26);
    x.fillStyle = colors.subtle;
    x.font = font(500, 8, fonts.mono);
    x.fillText("DOC", cx + 96, cy + 13);
  }

  return {
    phases: [
      { at: 0, label: "Llegan mensajes" },
      { at: 0.3, label: "Atiende solo" },
      { at: 0.55, label: "Organiza" },
      { at: 0.82, label: "Pasa a una persona" },
    ],
    // Anillos y fondo de puntos laten desde que el asistente se enciende.
    idle: (p) => p >= 0.28,
    draw(p, time) {
      x.clearRect(0, 0, W, H);

      /* fondo de puntos que respira cuando el asistente se enciende */
      const lit = seg(p, 0.28, 0.4);
      buckets.forEach((b) => (b.length = 0));
      for (const [dx, dy, dist] of DOTS) {
        const wave = lit ? (1 + Math.sin(time * 0.002 - dist)) / 2 : 0;
        buckets[Math.min(DOT_LEVELS - 1, Math.floor(wave * DOT_LEVELS))].push([dx, dy]);
      }
      x.fillStyle = colors.ink;
      buckets.forEach((b, lvl) => {
        if (!b.length) return;
        x.globalAlpha = 0.07 + lit * 0.1 * (lvl / (DOT_LEVELS - 1));
        x.beginPath();
        for (const [dx, dy] of b) x.rect(dx, dy, 1.4, 1.4);
        x.fill();
      });

      const mv = easeInOut(seg(p, 0.52, 0.6));
      const hub = [lerp(HUB0[0], HUB1_X, mv), HUB0[1]] as const;
      const cAlpha = 1 - seg(p, 0.52, 0.58);

      /* clientes */
      CL.forEach((_, i) => {
        const t = easeOut(seg(p, i * 0.006, 0.04 + i * 0.006)) * cAlpha;
        if (!t) return;
        const [px, py] = POS[i];
        x.globalAlpha = t * 0.18;
        x.strokeStyle = colors.ink;
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(hub[0], hub[1]);
        x.stroke();
        x.globalAlpha = t;
        x.fillStyle = colors.ink;
        x.beginPath();
        x.arc(px, py, 4, 0, Math.PI * 2);
        x.fill();
        const city = CITY[i];
        if (city) {
          x.fillStyle = colors.subtle;
          x.font = font(500, 9 * big, fonts.mono);
          const right = px > 400;
          x.textAlign = right ? "start" : "end";
          x.fillText(city.toUpperCase(), px + (right ? 9 : -9), py + 3);
          x.textAlign = "start";
        }
      });

      /* mensajes que llegan y respuestas que salen */
      let arrived = 0;
      let replied = 0;
      x.globalAlpha = cAlpha;
      x.fillStyle = colors.signal;
      x.beginPath();
      for (const m of MSG) {
        const t = seg(p, m.t0, m.t0 + m.d);
        if (t >= 1) arrived++;
        if (t <= 0 || t >= 1 || !cAlpha) continue;
        const [px, py] = POS[m.c];
        const e = easeInOut(t);
        x.roundRect(lerp(px, hub[0], e) - 6, lerp(py, hub[1], e) - 4, 12, 8, 3);
      }
      x.fill();
      x.fillStyle = colors.ink;
      x.beginPath();
      for (const m of REP) {
        const t = seg(p, m.t0, m.t0 + m.d);
        if (t >= 1) replied++;
        if (t <= 0 || t >= 1 || !cAlpha) continue;
        const [px, py] = POS[m.c];
        const e = easeInOut(t);
        const bx = lerp(hub[0], px, e);
        const by = lerp(hub[1], py, e);
        x.moveTo(bx + 3, by);
        x.arc(bx, by, 3, 0, Math.PI * 2);
      }
      x.fill();

      /* el centro: tu WhatsApp */
      const act = seg(p, 0.28, 0.33);
      if (act) {
        x.strokeStyle = WA;
        for (let k = 0; k < 3; k++) {
          const t = (time * 0.0004 + k / 3) % 1;
          x.globalAlpha = (1 - t) * 0.4 * act;
          x.beginPath();
          x.arc(hub[0], hub[1], 26 + t * 70, 0, Math.PI * 2);
          x.stroke();
        }
      }
      x.globalAlpha = 1;
      x.fillStyle = act ? WA : colors.line;
      x.beginPath();
      x.arc(hub[0], hub[1], 24, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = act ? colors.paper : colors.subtle;
      x.beginPath();
      x.roundRect(hub[0] - 11, hub[1] - 9, 22, 15, 5);
      x.fill();
      x.beginPath();
      x.moveTo(hub[0] - 6, hub[1] + 5);
      x.lineTo(hub[0] - 9, hub[1] + 11);
      x.lineTo(hub[0] - 1, hub[1] + 5);
      x.fill();
      x.textAlign = "center";
      x.fillStyle = colors.ink;
      x.font = font(700, 12 * big, fonts.display);
      x.fillText("Tu WhatsApp", hub[0], hub[1] + 44);
      const pend = Math.max(0, arrived - replied);
      x.font = font(500, 9.5 * big, fonts.mono);
      if (p < 0.55) {
        x.fillStyle = pend > 0 ? ALERT : colors.signal;
        x.fillText(`${pend} SIN RESPONDER`, hub[0], hub[1] + 44 + 16 * big);
      } else {
        x.fillStyle = colors.signal;
        x.fillText("TODOS ATENDIDOS", hub[0], hub[1] + 44 + 16 * big);
      }
      x.textAlign = "start";

      /* chat del asistente */
      const chatA = seg(p, 0.33, 0.36) * (1 - seg(p, 0.52, 0.55));
      if (chatA > 0) {
        CHAT.forEach(([who, txt], i) => {
          const t = easeOut(seg(p, 0.35 + i * 0.03, 0.38 + i * 0.03));
          if (!t) return;
          x.font = font(500, 10.5, fonts.display);
          const w = x.measureText(txt).width + 20;
          const mine = who === "u";
          bubble(mine ? 760 - w : 480, 96 + i * 34 + (1 - t) * 8, w, txt, mine, t * chatA);
        });
      }

      /* tablero */
      const kA = seg(p, 0.55, 0.6);
      if (kA > 0) {
        COLS.forEach(([cx, n], i) => {
          x.globalAlpha = kA;
          x.strokeStyle = colors.line;
          x.beginPath();
          x.roundRect(cx - 6, 70, 137, 400, 8);
          x.stroke();
          x.fillStyle = colors.muted;
          x.font = font(500, 9 * big, fonts.mono);
          const count = CARDS.filter((c) => c.col === i && p >= c.t0 + c.d).length;
          x.fillText(`${n} · ${count}`, cx + 2, 88);
        });
        CARDS.forEach((c) => {
          const t = seg(p, c.t0, c.t0 + c.d);
          if (!t) return;
          const e = easeInOut(t);
          const hl = c.col === 1 && c.row === 0 && p > 0.82;
          card(lerp(hub[0] - 62, COLS[c.col][0], e), lerp(hub[1] - 16, 100 + c.row * 40, e), c, Math.min(1, t * 3), hl);
        });

        /* el caso pasa a una persona */
        const hp = seg(p, 0.84, 0.92);
        if (hp > 0) {
          const sx = 567;
          const sy = 132;
          const ay = 430;
          x.globalAlpha = 1;
          x.strokeStyle = colors.signal;
          x.setLineDash([4, 4]);
          x.beginPath();
          x.moveTo(sx, sy);
          x.lineTo(sx, lerp(sy, ay - 22, easeOut(hp)));
          x.stroke();
          x.setLineDash([]);
          x.globalAlpha = seg(p, 0.9, 0.95);
          x.fillStyle = colors.signal;
          x.beginPath();
          x.arc(sx, ay, 18, 0, Math.PI * 2);
          x.fill();
          x.fillStyle = colors.paper;
          x.font = font(800, 12, fonts.display);
          x.textAlign = "center";
          x.fillText("AN", sx, ay + 4);
          x.fillStyle = colors.ink;
          x.font = font(600, 11 * big, fonts.display);
          x.fillText("Ana, de tu equipo, toma el caso", env.compact ? 520 : sx, ay + 36);
          x.textAlign = "start";
        }
      }
      x.globalAlpha = 1;
    },
    destroy() {
      root.replaceChildren();
    },
  };
};

export default createWhatsappScene;
