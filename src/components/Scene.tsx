"use client";

import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { LivlyCharacter } from "./LivlyCharacter";
import { fluffy } from "@/lib/fluffy";
import type { ActionKey, Livly, Mood } from "@/lib/livly";

type Pop = { id: number; emoji: string; x: number };
export type Point = { x: number; y: number };
export type Poop = { id: number; x: number; y: number; gems: number };

/** 리블리 발이 설 수 있는 잔디 영역 (섬 좌표) */
const GROUND = { cx: 215, cy: 512, rx: 168, ry: 44 };
export const HOME: Point = { x: 218, y: 524 };
export function clampToIsland({ x, y }: Point): Point {
  const dx = (x - GROUND.cx) / GROUND.rx;
  const dy = (y - GROUND.cy) / GROUND.ry;
  const d = Math.hypot(dx, dy);
  if (d <= 1) return { x, y };
  return { x: GROUND.cx + (dx / d) * GROUND.rx, y: GROUND.cy + (dy / d) * GROUND.ry };
}
const LIVLY = 140; // 리블리 그림 크기
const FOOT_Y = 132; // 그림 위쪽에서 발까지

type Props = {
  livly: Livly;
  mood: Mood;
  weather: string;
  bubble: string;
  pops: Pop[];
  onPostBox: () => void;
  /** BIO-RECORD 시트가 열려 있으면 섬을 위로 올린다 */
  raised?: boolean;
  pos: Point;
  onMove: (p: Point) => void;
  onTapLivly: () => void;
  shower: boolean;
  poops: Poop[];
  onCleanPoop: (id: number) => void;
  /** 방금 받은 돌봄 (잠깐 반응 동작을 한다). id가 바뀌면 동작을 다시 시작한다 */
  react?: { id: number; action: ActionKey } | null;
};

/** 돌봄별 반응 동작 (globals.css의 react-* 애니메이션) */
const REACT_CLASS: Record<ActionKey, string> = {
  feed: "react-nom",
  shower: "react-shiver",
  poop: "react-squat",
  pet: "react-wiggle",
  play: "react-hop",
  decorate: "react-tilt",
  nap: "react-sink",
  park: "react-hop",
};

/** 하늘에 떠가는 구름 [y, 크기, 한 바퀴 시간(초), 시작 지연(초)] */
const SKY_CLOUDS: [number, number, number, number][] = [
  [150, 1, 70, -10],
  [250, 0.7, 95, -50],
  [330, 0.85, 80, -30],
];

/** 글자 폭 어림값 (글꼴을 재기 전 첫 그림용). 한글은 1em, 나머지는 반 글자쯤 */
function roughTextWidth(text: string, size: number) {
  let em = 0;
  for (const ch of text) em += /[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7a3\uff00-\uffef…]/.test(ch) ? 1 : ch === " " ? 0.32 : 0.56;
  return em * size;
}

/*
 * 말풍선. SVG 도형과 글자로 직접 그린다.
 * (foreignObject 안의 HTML은 iOS 사파리에서 바깥 <g>의 transform을 무시해
 *  말풍선만 엉뚱한 자리에 그려졌다.)
 * 원점은 꼬리 바로 위, 말풍선 아랫변의 가운데.
 */
function SpeechBubble({ x, y, text }: { x: number; y: number; text: string }) {
  const textRef = useRef<SVGTextElement>(null);
  const rectRef = useRef<SVGRectElement>(null);
  const SIZE = 13;
  const PAD = 14;
  const rough = Math.ceil(roughTextWidth(text, SIZE)) + PAD * 2;

  // 실제 글자 폭을 재서 상자 폭을 맞춘다 (웹 글꼴이 늦게 와도 다시 잰다)
  useLayoutEffect(() => {
    let alive = true;
    const fit = () => {
      const t = textRef.current;
      const r = rectRef.current;
      if (!alive || !t || !r) return;
      const w = Math.ceil(t.getComputedTextLength()) + PAD * 2;
      r.setAttribute("width", String(w));
      r.setAttribute("x", String(-w / 2));
    };
    fit();
    document.fonts?.ready.then(fit);
    return () => {
      alive = false;
    };
  });

  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <g filter="url(#speechShadow)">
        <rect ref={rectRef} x={-rough / 2} y={-32} width={rough} height={32} rx={12} fill="#fff" />
        <path d="M-7 -0.5 L0 7 L7 -0.5 Z" fill="#fff" />
      </g>
      <text ref={textRef} x={0} y={-11.5} fontSize={SIZE} textAnchor="middle" fill="#4a2e14">
        {text}
      </text>
    </g>
  );
}

function Butterfly({ x, y, color, delay }: { x: number; y: number; color: string; delay: number }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <g className="flutter-path" style={{ animationDelay: `${delay}s` }}>
        <g className="flutter-wing">
          <ellipse cx="-5" cy="-2" rx="5.5" ry="7" fill={color} stroke="#fff" strokeWidth="0.8" />
          <ellipse cx="5" cy="-2" rx="5.5" ry="7" fill={color} stroke="#fff" strokeWidth="0.8" />
        </g>
        <rect x="-0.8" y="-6" width="1.6" height="10" rx="0.8" fill="#5a4632" />
      </g>
    </g>
  );
}

/*
 * 흰 배경 위에 놓인 원형 디오라마 섬.
 * 좌표계 430 x 800, 섬 윗면 중심 (215, 520).
 */

// 나무 잎 덩어리 [cx, cy, r, 색]
const CANOPY: [number, number, number, string][] = [
  [130, 300, 62, "#5f9e2c"], [300, 300, 66, "#5f9e2c"], [215, 220, 86, "#6aa832"],
  [150, 236, 64, "#86bf3c"], [282, 232, 66, "#7cb636"], [215, 300, 70, "#79b335"],
  [166, 168, 56, "#9fcb45"], [262, 162, 58, "#93c33f"], [214, 130, 48, "#a9d24c"],
  [112, 262, 40, "#93c33f"], [322, 262, 42, "#86bf3c"],
];
const APPLES: [number, number][] = [[214, 176], [150, 254], [292, 250], [214, 280], [118, 300], [318, 306]];

function Apple({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="24" fill="url(#appleGlow)" className="glow-pulse" />
      <path d="M0 -10 C-6 -16 -18 -14 -18 -1 C-18 12 -8 18 0 15 C8 18 18 12 18 -1 C18 -14 6 -16 0 -10 Z" fill="url(#apple)" />
      <path d="M0 -10 C0 -16 2 -20 4 -22" stroke="#6b3d1a" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M2 -18 C8 -24 14 -20 14 -20 C10 -14 4 -15 2 -18 Z" fill="#7ab83a" />
      <ellipse cx="-8" cy="-3" rx="4" ry="6" fill="#fff" opacity="0.55" transform="rotate(20 -8 -3)" />
    </g>
  );
}

/** 별 모양 꽃 */
function Star({ x, y, s = 1, c, core = "#ffe65c", petals = 5 }: { x: number; y: number; s?: number; c: string; core?: string; petals?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {Array.from({ length: petals }, (_, i) => (
        <ellipse key={i} cx="0" cy="-6" rx="4.2" ry="6.4" fill={c} transform={`rotate(${(360 / petals) * i})`} />
      ))}
      <circle r="2.6" fill={core} />
    </g>
  );
}

function FlowerBed({ x, y, s = 1, flowers }: { x: number; y: number; s?: number; flowers: [number, number, string, string?][] }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={fluffy(0, 6, 46, 24, 14, 4)} fill="#2f7a2a" />
      <path d={fluffy(-2, 2, 42, 20, 13, 4)} fill="#3f9332" />
      {[[-26, 4], [-6, -6], [16, 2], [30, 10], [-14, 14], [6, 14]].map(([lx, ly], i) => (
        <ellipse key={i} cx={lx} cy={ly} rx="9" ry="5" fill="#57a83c" transform={`rotate(${i * 37} ${lx} ${ly})`} />
      ))}
      {flowers.map(([fx, fy, c, core], i) => (
        <Star key={i} x={fx} y={fy} c={c} core={core} />
      ))}
    </g>
  );
}

export function Scene({ livly, mood, weather, bubble, pops, onPostBox, raised = false, pos, onMove, onTapLivly, shower, poops, onCleanPoop, react }: Props) {
  const islandRef = useRef<SVGGElement>(null);
  const drag = useRef<{ sx: number; sy: number; moved: boolean } | null>(null);
  const [held, setHeld] = useState<Point | null>(null);

  // 화면 좌표 → 섬 좌표
  const toIsland = (e: PointerEvent) => {
    const m = islandRef.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  const onDown = (e: PointerEvent<SVGGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { sx: e.clientX, sy: e.clientY, moved: false };
  };
  const onDrag = (e: PointerEvent<SVGGElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) d.moved = true;
    if (d.moved) {
      const p = toIsland(e);
      // 등을 잡고 들어 올린 느낌: 손가락 아래로 발이 매달린다
      if (p) setHeld({ x: p.x, y: p.y + 70 });
    }
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) onTapLivly();
    else if (held) onMove(clampToIsland(held));
    setHeld(null);
  };

  const at = held ?? pos;
  const ground = clampToIsland(at);
  const shownMood: Mood = held ? "신남" : mood;
  const shownBubble = held ? "우와, 높다!" : bubble;

  const windy = weather.includes("바람");
  const sunny = weather === "맑음";
  const grey = weather.includes("비") || weather === "흐림";

  return (
    <div className={`absolute inset-0 overflow-hidden ${weather.includes("비") || weather === "흐림" ? "scene-sky-grey" : "scene-sky"}`}>
      <svg viewBox="0 0 430 800" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
        <defs>
          <radialGradient id="appleGlow">
            <stop offset="0" stopColor="#fff36b" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff36b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="apple" cx="35%" cy="30%" r="80%">
            <stop offset="0" stopColor="#ff6a5a" />
            <stop offset="0.55" stopColor="#e3141b" />
            <stop offset="1" stopColor="#9c0d12" />
          </radialGradient>
          <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a3cf3a" />
            <stop offset="1" stopColor="#6fae2a" />
          </linearGradient>
          <linearGradient id="wood" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8a3f1c" />
            <stop offset="0.35" stopColor="#b0622f" />
            <stop offset="0.7" stopColor="#a3552a" />
            <stop offset="1" stopColor="#7a3517" />
          </linearGradient>
          <linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7a4a26" />
            <stop offset="0.5" stopColor="#a7703f" />
            <stop offset="1" stopColor="#6b3f20" />
          </linearGradient>
          <linearGradient id="plate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe08a" />
            <stop offset="0.5" stopColor="#e2a52c" />
            <stop offset="1" stopColor="#b87a12" />
          </linearGradient>
          <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff3b30" />
            <stop offset="1" stopColor="#c8161b" />
          </linearGradient>
          <radialGradient id="cloud" cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#cfe9ea" />
          </radialGradient>
          <linearGradient id="gem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#d8f3ff" />
            <stop offset="0.5" stopColor="#7cc8f0" />
            <stop offset="1" stopColor="#3b8fd0" />
          </linearGradient>
          <radialGradient id="gemGlow">
            <stop offset="0" stopColor="#bfe9ff" stopOpacity="0.8" />
            <stop offset="1" stopColor="#bfe9ff" stopOpacity="0" />
          </radialGradient>
          <filter id="speechShadow" x="-20%" y="-50%" width="140%" height="220%">
            <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#3c2814" floodOpacity="0.18" />
          </filter>
          <filter id="blur6" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>

        {/* 하늘에 천천히 떠가는 구름 (섬 뒤) */}
        <g pointerEvents="none" opacity={grey ? 0.95 : 0.8}>
          {SKY_CLOUDS.map(([y, s, dur, delay]) => (
            <g key={y} className="sky-drift" style={{ animationDuration: `${dur}s`, animationDelay: `${delay}s` }}>
              <g transform={`translate(0 ${y}) scale(${s})`}>
                <path d={fluffy(0, 0, 46, 16, 11, 4)} fill={grey ? "#dfe6ec" : "#ffffff"} />
                <path d={fluffy(-12, -8, 22, 11, 8, 3)} fill={grey ? "#eef2f5" : "#ffffff"} />
              </g>
            </g>
          ))}
        </g>

        <g ref={islandRef} style={{ transform: `translate(17px, ${raised ? -70 : 24}px) scale(0.92)`, transition: "transform 0.35s ease" }}>
        {/* 바닥 그림자 */}
        <ellipse cx="215" cy="636" rx="190" ry="20" fill="#7a6a5a" opacity="0.18" filter="url(#blur6)" />

        {/* 나무 원통 받침 */}
        <path d="M17 520 L17 586 A198 62 0 0 0 413 586 L413 520 Z" fill="url(#wood)" />
        <g stroke="#d08a52" strokeWidth="1.6" fill="none" opacity="0.5" strokeLinecap="round">
          <path d="M40 560 C80 584 120 592 160 594" />
          <path d="M260 600 C310 596 360 584 392 566" />
          <path d="M70 590 C110 606 150 612 190 612" />
          <path d="M300 582 C330 580 350 574 370 566" />
        </g>
        {/* 금색 명판 */}
        <g transform="translate(215 612)">
          <path d="M-96 -20 h192 a10 10 0 0 1 10 10 v20 a10 10 0 0 1 -10 10 h-192 a10 10 0 0 1 -10 -10 v-20 a10 10 0 0 1 10 -10 Z" fill="url(#plate)" stroke="#a06a10" strokeWidth="1.5" />
          <circle cx="-94" cy="0" r="4" fill="#ffe9a8" stroke="#a06a10" />
          <circle cx="94" cy="0" r="4" fill="#ffe9a8" stroke="#a06a10" />
          <path d="M-80 -14 h160" stroke="#fff3c4" strokeWidth="1.5" opacity="0.7" />
          <text y="7" textAnchor="middle" fontSize="19" fill="#8a5a0c" className="font-latin" letterSpacing="1">
            {livly.name}&apos;s Field Note
          </text>
        </g>

        {/* 잔디 윗면 (가장자리가 몽글몽글 받침 위로 넘침) */}
        <path d={fluffy(215, 524, 200, 66, 56, 3.2)} fill="#5f9e26" />
        <path d={fluffy(215, 518, 197, 62, 56, 3)} fill="url(#grass)" />
        <ellipse cx="215" cy="500" rx="150" ry="34" fill="#b8dc4a" opacity="0.45" />
        {[[70, 520], [120, 552], [300, 548], [350, 512], [250, 480], [170, 470], [330, 488], [90, 488]].map(([x, y], i) => (
          <path key={i} d={fluffy(x, y, 6, 4, 5, 1.4, i)} fill="#8cc23a" />
        ))}

        {/* 나무 */}
        <path d="M196 470 C200 420 194 380 186 342 L246 342 C236 380 232 420 238 470 C230 478 204 478 196 470 Z" fill="url(#trunk)" />
        <path d="M180 470 C188 460 196 462 200 452 M236 452 C240 462 250 462 256 472" stroke="#6b3f20" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M206 380 C210 404 206 428 212 452 M226 372 C228 392 224 410 228 430" stroke="#5a3418" strokeWidth="2" fill="none" opacity="0.5" />
        {CANOPY.map(([x, y, r, c], i) => (
          <path key={i} d={fluffy(x, y, r, r * 0.92, Math.round(r / 4.2), r * 0.045, i)} fill={c} />
        ))}
        {CANOPY.slice(6).map(([x, y, r], i) => (
          <ellipse key={i} cx={x - r * 0.25} cy={y - r * 0.35} rx={r * 0.4} ry={r * 0.22} fill="#d4ec78" opacity="0.35" />
        ))}
        {APPLES.map(([x, y], i) => (
          <Apple key={i} x={x} y={y} />
        ))}

        {/* 팻말 */}
        <g transform="translate(86 448) rotate(-8)">
          <rect x="-3" y="0" width="7" height="44" fill="#8a5a2a" />
          <path d="M-36 -28 h70 l4 4 v26 l-4 4 h-70 l-4 -4 v-26 Z" fill="#b8792f" stroke="#7a4a1a" strokeWidth="2" />
          <text x="-1" y="-9" textAnchor="middle" fontSize="12" fill="#fff6dc" className="font-game">
            {livly.name}네 섬
          </text>
        </g>

        {/* 집 + 울타리 */}
        <g transform="translate(326 412)">
          <path d="M28 -2 l10 -14 l10 14 v52 h-20 Z M50 0 l10 -12 l10 12 v46 h-20 Z" fill="#d9a55a" stroke="#a06a2a" strokeWidth="1.5" />
          <path d="M28 18 h44 M28 36 h44" stroke="#a06a2a" strokeWidth="4" />
          <path d="M-38 6 h70 v52 h-70 Z" fill="#fbf8f0" stroke="#c9bba0" strokeWidth="1.5" />
          <path d="M-38 18 h70 M-38 30 h70 M-38 42 h70" stroke="#e2d8c4" strokeWidth="1.2" />
          <path d="M-46 10 L-3 -30 L40 10 Z" fill="url(#roof)" stroke="#9a1015" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M-36 2 L-3 -22 L30 2 M-26 -6 L-3 -14 L20 -6" stroke="#ff7a6a" strokeWidth="1.5" fill="none" opacity="0.7" />
          <rect x="-12" y="26" width="18" height="32" rx="2" fill="#8a5a2a" />
          <rect x="-32" y="16" width="14" height="14" fill="#cfe7f2" stroke="#8a5a2a" strokeWidth="1.5" />
        </g>

        {/* NOTE 우체통 (누르면 관찰일지) */}
        <g transform="translate(296 486)" className="cursor-pointer" onClick={onPostBox}>
          <rect x="-2.5" y="8" width="5" height="28" fill="#8a5a2a" />
          <path d="M-16 -8 h32 v18 h-32 Z M-16 -8 C-16 -22 16 -22 16 -8" fill="url(#roof)" stroke="#9a1015" strokeWidth="1.5" />
          <path d="M16 -6 v-14 h9 v6 h-9" fill="#ffd54a" stroke="#b0820f" strokeWidth="1.2" />
          <text x="0" y="6" textAnchor="middle" fontSize="7" fill="#fff" fontWeight="bold">NOTE</text>
        </g>

        {/* 화단 */}
        <FlowerBed x={92} y={530} s={1.05} flowers={[[-24, -6, "#4b3d99", "#d6d0ff"], [-6, -12, "#5a4aa8", "#d6d0ff"], [12, -6, "#4b3d99", "#d6d0ff"], [-16, 6, "#5a4aa8", "#d6d0ff"]]} />
        <FlowerBed x={150} y={566} s={0.95} flowers={[[-24, -4, "#fffbe8"], [-6, -10, "#fffbe8"], [12, -4, "#fffbe8"], [28, 4, "#fffbe8"], [-12, 8, "#fffbe8"], [6, 8, "#fffbe8"]]} />
        <FlowerBed x={350} y={540} s={1.1} flowers={[[-28, 4, "#f2561d", "#ffb347"], [-10, -2, "#f2561d", "#ffb347"], [8, 6, "#f2561d", "#ffb347"], [22, -10, "#ffd21f", "#f2a01d"], [34, 0, "#ffd21f", "#f2a01d"], [-20, 14, "#f2561d", "#ffb347"]]} />

        {/* 리블리가 싼 보석 (누르면 줍는다) */}
        {poops.map((p) => (
          <g key={p.id} transform={`translate(${p.x} ${p.y})`} className="cursor-pointer" onClick={() => onCleanPoop(p.id)}>
            <g className="poop-in">
              <ellipse cx="0" cy="2" rx="13" ry="3.5" fill="#3a5a1a" opacity="0.25" />
              <circle cx="0" cy="-12" r="18" fill="url(#gemGlow)" className="glow-pulse" />
              <path d="M-10 -16 L-5 -22 L5 -22 L10 -16 L0 0 Z" fill="url(#gem)" stroke="#2f7fb8" strokeWidth="1" strokeLinejoin="round" />
              <path d="M-10 -16 H10 M-5 -22 L-2 -16 L0 0 M5 -22 L2 -16" stroke="#e8f7ff" strokeWidth="0.8" fill="none" opacity="0.8" />
              <path d="M-4 -20 L-1 -17" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
              {p.gems > 1 && (
                <text x="12" y="-18" fontSize="10" fill="#2f7fb8" fontWeight="bold">
                  ×{p.gems}
                </text>
              )}
            </g>
          </g>
        ))}

        {/* 리블리 (잡고 끌면 옮길 수 있음, 톡 누르면 쓰다듬기) */}
        <ellipse cx={ground.x} cy={ground.y + 2} rx={held ? 30 : 40} ry={held ? 6 : 8} fill="#2d4a1e" opacity={held ? 0.15 : 0} />
        <g
          transform={`translate(${at.x - LIVLY / 2} ${at.y - FOOT_Y})`}
          className={held ? "cursor-grabbing" : "cursor-grab"}
          style={{ touchAction: "none", transition: held ? "none" : "transform 0.25s" }}
          onPointerDown={onDown}
          onPointerMove={onDrag}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <g key={held ? "held" : (react?.id ?? "idle")} className={held ? "dangle" : react ? REACT_CLASS[react.action] : "livly-bob"}>
            <LivlyCharacter color={livly.color} accent={livly.accent} mood={shownMood} size={LIVLY} bob={false} blink />
          </g>
        </g>
        {pops.map((p) => (
          <text key={p.id} x={at.x - 36 + p.x} y={at.y - 104} fontSize="28" className="pop">
            {p.emoji}
          </text>
        ))}

        {/* 샤워: 리블리 머리 위에 뜨는 비구름 */}
        {shower && (
          <g transform={`translate(${at.x} ${at.y - 186})`} className="cloud-in">
            <g stroke="#7cc3e8" strokeWidth="2.4" strokeLinecap="round" opacity="0.85">
              {Array.from({ length: 9 }, (_, i) => (
                <line key={i} x1={-36 + i * 9} y1={12} x2={-37 + i * 9} y2={26} className="drop" style={{ animationDelay: `${(i * 0.17) % 0.9}s` }} />
              ))}
            </g>
            <path d={fluffy(0, 0, 50, 20, 12, 5)} fill="url(#cloud)" />
            <path d={fluffy(-14, -8, 24, 12, 8, 3)} fill="#fff" opacity="0.8" />
          </g>
        )}

        {/* 맑은 날에는 화단 위로 나비가 난다 */}
        {(sunny || weather === "구름 조금") && (
          <>
            <Butterfly x={96} y={470} color="#ffd66b" delay={0} />
            <Butterfly x={352} y={486} color="#ff9fc0" delay={-3.5} />
          </>
        )}

        {/* 날씨는 은은하게만 */}
        {sunny && (
          <g fill="#ffe24a" className="twinkle">
            {[[120, 200], [300, 170], [250, 330], [160, 320], [340, 240], [196, 116]].map(([x, y], i) => (
              <path key={i} d={`M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6} Z`} style={{ animationDelay: `${i * 0.4}s` }} />
            ))}
          </g>
        )}
        {windy && (
          <g stroke="#bfe0c0" strokeWidth="2.5" fill="none" strokeLinecap="round" className="breeze">
            <path d="M40 260 C80 250 110 270 150 258" />
            <path d="M290 360 C330 350 360 368 400 356" />
          </g>
        )}

        {/* 말풍선 */}
        {!shower && <SpeechBubble x={at.x} y={at.y - 130} text={shownBubble} />}
        </g>
      </svg>
    </div>
  );
}
