import { useId } from "react";
import type { Mood } from "@/lib/livly";
import { fluffy } from "@/lib/fluffy";

type Props = { color: string; accent: string; mood: Mood; size?: number; bob?: boolean; /** 가끔 눈을 깜빡인다 (섬 위의 리블리용) */ blink?: boolean; /** 리블리 id (미사용, 호환용) */ artId?: string };

/** hex 색을 밝게(+) 또는 어둡게(-) */
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt))));
  const r = f(n >> 16);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/**
 * 자체 일러스트 리블리. 파스텔 털, 몽글몽글한 외곽, 반짝이는 큰 눈의 작은 정령 동물.
 */
export function LivlyCharacter({ color, accent, mood, size = 180, bob = true, blink = false }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const line = shade(color, -0.42);
  const ink = shade(accent, -0.72);
  const dark = shade(color, -0.2);
  const light = shade(color, 0.55);
  const g = (name: string) => `url(#${name}-${uid})`;
  const sw = 1.4;

  const eye = (cx: number, flip = false) => {
    switch (mood) {
      case "신남":
      case "행복":
        return (
          <>
            <path d={`M${cx - 12} 106 q12 -15 24 0`} stroke={ink} strokeWidth="4.2" fill="none" strokeLinecap="round" />
            <path d={`M${cx - 6} 110 q6 3 12 0`} stroke={accent} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.6" />
          </>
        );
      case "나른함":
        return (
          <>
            <path d={`M${cx - 13} 104 q13 4 26 0`} stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d={`M${cx - 10} 106 q10 9 20 0`} fill={g("iris")} />
            <path d={flip ? `M${cx + 13} 104 l4 -3` : `M${cx - 13} 104 l-4 -3`} stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          </>
        );
      default: {
        const browY = mood === "삐침" ? 82 : 80;
        return (
          <>
            {mood === "삐침" && (
              <path d={flip ? `M${cx + 12} ${browY} l-18 7` : `M${cx - 12} ${browY} l18 7`} stroke={ink} strokeWidth="3.6" strokeLinecap="round" />
            )}
            {mood === "시무룩" && (
              <path d={flip ? `M${cx + 11} 85 q-11 -7 -22 2` : `M${cx - 11} 85 q11 -7 22 2`} stroke={ink} strokeWidth="3.2" fill="none" strokeLinecap="round" />
            )}
            {/* 눈 전체를 한 묶음으로 두고, 깜빡일 때 세로로 접는다 */}
            <g className={blink ? "livly-blink" : undefined} style={{ transformOrigin: `${cx}px 106px` }}>
              <ellipse cx={cx} cy="104" rx="13" ry="16" fill="#fff" />
              <ellipse cx={cx} cy="105" rx="12" ry="15" fill={g("iris")} />
              <ellipse cx={cx} cy="107" rx="5.5" ry="7.5" fill={ink} opacity="0.85" />
              {/* 윗눈꺼풀 */}
              <path d={`M${cx - 12.5} 98 Q${cx} 86 ${cx + 12.5} 98`} stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
              {/* 반짝임 */}
              <ellipse cx={cx + 4} cy="98" rx="4.6" ry="5.6" fill="#fff" />
              <circle cx={cx - 5} cy="112" r="2.4" fill="#fff" opacity="0.9" />
              <circle cx={cx + 6} cy="113" r="1.3" fill="#fff" opacity="0.8" />
            </g>
          </>
        );
      }
    }
  };

  const mouth =
    mood === "시무룩" || mood === "삐침" ? (
      <path d="M95 129 q5 -4 10 0" stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    ) : mood === "배고픔" || mood === "궁금" ? (
      <ellipse cx="100" cy="128" rx="4" ry="5" fill="#b84d5e" stroke={ink} strokeWidth="1.3" />
    ) : mood === "신남" ? (
      <path d="M92 124 q8 13 16 0 z" fill="#e0707f" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
    ) : (
      <path d="M94 124 q3 4.5 6 0 q3 4.5 6 0" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    );

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={bob ? "livly-bob" : undefined} role="img" aria-label={`기분: ${mood}`}>
      <defs>
        <radialGradient id={`fur-${uid}`} cx="40%" cy="28%" r="80%">
          <stop offset="0" stopColor={shade(color, 0.7)} />
          <stop offset="0.45" stopColor={shade(color, 0.2)} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <linearGradient id={`ear-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(accent, 0.55)} />
          <stop offset="1" stopColor={shade(accent, 0.1)} />
        </linearGradient>
        <linearGradient id={`iris-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(accent, -0.6)} />
          <stop offset="0.55" stopColor={shade(accent, -0.15)} />
          <stop offset="1" stopColor={shade(accent, 0.45)} />
        </linearGradient>
        <radialGradient id={`mane-${uid}`} cx="50%" cy="30%" r="70%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor={light} />
        </radialGradient>
        <radialGradient id={`blush-${uid}`}>
          <stop offset="0" stopColor={accent} stopOpacity="0.75" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`shine-${uid}`}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 그림자 */}
      <ellipse cx="100" cy="189" rx="44" ry="6.5" fill="#2d4a1e" opacity="0.2" />

      {/* 꼬리: 크게 말린 솜털 꼬리 */}
      <path d="M128 176 C160 180 178 160 176 132 C174 116 164 104 152 104 C160 118 158 134 146 146 C138 156 128 160 120 162 Z" fill={g("fur")} stroke={line} strokeWidth={sw} />
      <path d={fluffy(158, 106, 17, 14, 11, 2.6)} fill={g("mane")} stroke={line} strokeWidth={sw} />

      {/* 귀: 길게 늘어진 깃털 귀 */}
      <path d="M66 70 C44 62 20 40 16 14 C38 16 62 34 80 58 Z" fill={g("fur")} stroke={line} strokeWidth={sw} />
      <path d="M64 62 C48 54 32 40 26 24 C42 28 58 40 72 56 Z" fill={g("ear")} />
      <path d="M134 70 C156 62 180 40 184 14 C162 16 138 34 120 58 Z" fill={g("fur")} stroke={line} strokeWidth={sw} />
      <path d="M136 62 C152 54 168 40 174 24 C158 28 142 40 128 56 Z" fill={g("ear")} />
      <path d={fluffy(19, 16, 7, 6, 7, 1.6)} fill={g("mane")} stroke={line} strokeWidth="1.1" />
      <path d={fluffy(181, 16, 7, 6, 7, 1.6)} fill={g("mane")} stroke={line} strokeWidth="1.1" />

      {/* 몸 */}
      <ellipse cx="100" cy="160" rx="38" ry="28" fill={g("fur")} stroke={line} strokeWidth={sw} />
      <path d={fluffy(100, 144, 26, 15, 11, 3.2, 0.3)} fill={g("mane")} stroke={shade(color, -0.12)} strokeWidth="1" />

      {/* 발 */}
      <ellipse cx="82" cy="181" rx="13" ry="8" fill={g("fur")} stroke={line} strokeWidth={sw} />
      <ellipse cx="118" cy="181" rx="13" ry="8" fill={g("fur")} stroke={line} strokeWidth={sw} />
      <ellipse cx="85" cy="168" rx="8.5" ry="7.5" fill={light} stroke={line} strokeWidth={sw} />
      <ellipse cx="115" cy="168" rx="8.5" ry="7.5" fill={light} stroke={line} strokeWidth={sw} />
      <path d="M82 171 v-3 M88 171 v-3 M112 171 v-3 M118 171 v-3" stroke={line} strokeWidth="1.1" strokeLinecap="round" />

      {/* 머리 (몽글몽글한 털 외곽) */}
      <path d={fluffy(100, 100, 58, 45, 24, 2.8, 0.13)} fill={g("fur")} stroke={line} strokeWidth={sw} />
      <path d={fluffy(46, 114, 12, 10, 8, 2.4, 0.4)} fill={g("fur")} />
      <path d={fluffy(154, 114, 12, 10, 8, 2.4, 0.4)} fill={g("fur")} />
      <ellipse cx="80" cy="74" rx="30" ry="16" fill={g("shine")} />
      {/* 앞머리 */}
      <path d="M74 60 q10 4 14 16 q4 -12 12 -14 q6 10 4 18 q8 -12 22 -14 q-20 -18 -52 -6 Z" fill={shade(color, 0.45)} opacity="0.9" />

      {/* 머리 장식: 새싹과 작은 꽃 */}
      <path d="M102 58 C102 44 100 36 96 30" stroke="#5c9a4c" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M97 36 C84 24 70 28 70 28 C76 42 92 42 97 36 Z" fill="#9edb86" stroke="#5c9a4c" strokeWidth="1.1" />
      <path d="M98 34 C108 18 126 22 126 22 C120 38 104 40 98 34 Z" fill="#c4ecaa" stroke="#5c9a4c" strokeWidth="1.1" />
      <g transform="translate(136 64)">
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} cx="0" cy="-6" rx="4.4" ry="6.2" fill="#fff6fa" stroke={shade(accent, -0.15)} strokeWidth="0.9" transform={`rotate(${r})`} />
        ))}
        <circle r="3.4" fill="#ffd66b" />
      </g>

      {/* 얼굴 */}
      {eye(76)}
      {eye(124, true)}
      <ellipse cx="60" cy="122" rx="13" ry="8" fill={g("blush")} />
      <ellipse cx="140" cy="122" rx="13" ry="8" fill={g("blush")} />
      <path d="M97.5 118 q2.5 2.6 5 0 q-2.5 -1.8 -5 0 Z" fill={ink} />
      {mouth}
    </svg>
  );
}
