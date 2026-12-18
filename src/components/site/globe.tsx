"use client";

import { useEffect, useRef } from "react";

/*
  A dotted globe that swings slowly around Nigeria, with Ilorin marked.
  Land is drawn from coarse hand-made outlines (decorative, not a map).
  Canvas, no packages. Static under reduced motion and on small screens;
  pauses when off screen or in a background tab; 30 fps cap.
*/

type P = [number, number]; // [lon, lat]

const LAND: P[][] = [
  // Africa
  [[-17,21],[-16,28],[-10,30],[-6,36],[10,37],[11,33],[20,31],[25,32],[32,31],[34,28],[37,22],[43,12],[51,12],[44,2],[40,-5],[40,-15],[35,-24],[32,-29],[27,-34],[20,-35],[18,-31],[15,-27],[12,-18],[13,-10],[9,-1],[9,4],[5,6],[-4,5],[-8,4],[-13,8],[-17,14]],
  [[44,-25],[47,-25],[50,-15],[49,-12],[44,-17]],
  // Europe
  [[-9,37],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[10,58],[5,62],[15,69],[25,71],[30,70],[40,67],[40,60],[30,55],[40,50],[30,45],[27,41],[22,37],[16,40],[13,45],[8,44],[3,42],[-1,37]],
  [[-5,50],[1,51],[0,53],[-3,56],[-6,58],[-5,55],[-3,54],[-5,52]],
  // Asia
  [[27,41],[36,36],[35,32],[34,28],[39,21],[43,13],[52,16],[57,23],[57,19],[66,25],[72,21],[77,8],[80,13],[88,22],[92,22],[98,16],[100,8],[104,1],[105,10],[109,12],[107,21],[118,24],[122,31],[121,39],[127,38],[129,35],[130,43],[141,46],[142,53],[136,54],[141,60],[156,58],[163,62],[180,66],[180,71],[140,73],[110,77],[90,76],[70,73],[60,70],[40,67],[40,60],[30,55],[40,50],[30,45]],
  [[109,1],[117,7],[119,1],[116,-4],[110,-3]],
  [[95,5],[106,-6],[104,-6],[95,3]],
  [[130,31],[141,36],[142,45],[140,41],[131,34]],
  // Australia
  [[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[131,-31],[115,-34],[113,-26]],
  // Americas
  [[-168,66],[-156,71],[-125,70],[-95,72],[-80,63],[-64,60],[-56,52],[-66,45],[-70,41],[-76,35],[-81,31],[-80,25],[-84,30],[-90,29],[-97,26],[-97,21],[-87,21],[-88,16],[-83,10],[-79,9],[-86,13],[-92,15],[-105,20],[-110,24],[-117,32],[-124,40],[-124,48],[-133,57],[-150,60],[-165,60]],
  [[-50,60],[-42,60],[-20,70],[-20,80],[-60,82],[-70,77],[-55,68]],
  [[-80,9],[-72,12],[-62,11],[-50,2],[-35,-5],[-39,-15],[-48,-26],[-58,-34],[-65,-41],[-68,-52],[-73,-52],[-74,-42],[-71,-30],[-71,-18],[-76,-14],[-81,-5],[-79,1]],
];

const NIGERIA: P[] = [[2.7,6.4],[2.7,9.1],[3.6,10.3],[3.6,11.7],[4.1,13.5],[6,13.6],[7.8,13.3],[9.6,12.8],[12.2,13.1],[13.6,13.7],[14.2,12.5],[14.6,11.5],[13.6,10.2],[13.2,8.4],[12.2,7.4],[11,6.5],[9.8,6.5],[8.5,4.7],[7,4.4],[5.6,4.3],[4.4,6.3]];
const ILORIN: P = [4.55, 8.5];

function inside([x, y]: P, poly: P[]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function buildDots() {
  const land: P[] = [];
  const nigeria: P[] = [];
  for (let lat = -58; lat <= 80; lat += 2.6) {
    const step = 2.6 / Math.max(0.25, Math.cos((lat * Math.PI) / 180));
    for (let lon = -180; lon < 180; lon += step) {
      const p: P = [lon, lat];
      if (inside(p, NIGERIA)) continue;
      if (LAND.some((poly) => inside(p, poly))) land.push(p);
    }
  }
  for (let lat = 4; lat <= 14; lat += 0.9) for (let lon = 2.5; lon <= 15; lon += 0.9) if (inside([lon, lat], NIGERIA)) nigeria.push([lon, lat]);
  return { land, nigeria };
}

const RAD = Math.PI / 180;

export function Globe({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { land, nigeria } = buildDots();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 767px)");
    const lat0 = 9 * RAD;
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let visible = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (t: number) => {
      const R = Math.min(w, h) * 0.46;
      const cx = w / 2;
      const cy = h / 2;
      const lon0 = (8 + 48 * Math.sin((t / 46000) * Math.PI * 2)) * RAD;
      ctx.clearRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
      glow.addColorStop(0, "rgba(64,110,255,0.20)");
      glow.addColorStop(1, "rgba(31,79,216,0.04)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(140,170,255,0.18)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const project = ([lon, lat]: P): [number, number, number] | null => {
        const l = lon * RAD - lon0;
        const p = lat * RAD;
        const z = Math.sin(lat0) * Math.sin(p) + Math.cos(lat0) * Math.cos(p) * Math.cos(l);
        if (z <= 0) return null;
        return [cx + R * Math.cos(p) * Math.sin(l), cy - R * (Math.cos(lat0) * Math.sin(p) - Math.sin(lat0) * Math.cos(p) * Math.cos(l)), z];
      };

      for (const d of land) {
        const q = project(d);
        if (!q) continue;
        ctx.fillStyle = `rgba(170,192,255,${0.12 + q[2] * 0.5})`;
        ctx.fillRect(q[0] - 0.9, q[1] - 0.9, 1.8, 1.8);
      }
      ctx.fillStyle = "#7d9dff";
      for (const d of nigeria) {
        const q = project(d);
        if (!q) continue;
        ctx.beginPath();
        ctx.arc(q[0], q[1], 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const il = project(ILORIN);
      if (il) {
        const pulse = reduce.matches ? 0.5 : (t / 1800) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - pulse)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(il[0], il[1], 4 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(il[0], il[1], 3.2, 0, Math.PI * 2);
        ctx.fill();
        const lx = il[0] - 56;
        const ly = il[1] - 34;
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(il[0] - 3, il[1] - 3);
        ctx.lineTo(lx + 44, ly + 6);
        ctx.stroke();
        ctx.font = "600 13px ui-sans-serif, system-ui, sans-serif";
        ctx.fillStyle = "#fff";
        ctx.textAlign = "right";
        ctx.fillText("Ilorin", lx + 40, ly + 10);
      }
      const ng = project([9.5, 10.6]);
      if (ng) {
        ctx.font = "500 11px ui-sans-serif, system-ui, sans-serif";
        ctx.fillStyle = "rgba(200,215,255,0.75)";
        ctx.textAlign = "left";
        ctx.fillText("NIGERIA", ng[0] + 26, ng[1] - 18);
      }
    };

    const animated = () => !reduce.matches && !small.matches;
    const loop = (t: number) => {
      raf = 0;
      if (!visible || !animated()) return;
      if (t - last >= 33) {
        last = t;
        draw(t);
      }
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!raf && visible && animated()) raf = requestAnimationFrame(loop);
    };

    resize();
    draw(0);
    start();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !document.hidden;
      start();
    });
    io.observe(canvas);
    const onVis = () => {
      visible = !document.hidden;
      start();
    };
    const onResize = () => {
      resize();
      draw(performance.now());
      start();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("resize", onResize);
    reduce.addEventListener("change", onResize);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      reduce.removeEventListener("change", onResize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={className} />;
}
