import type { ReactNode } from "react";
import type { DiaryScene } from "@/lib/livly";

/**
 * 그림일기 소품: 일지의 중심 장면을 리블리 주변에 그린다. 모두 자체 일러스트.
 * 좌표계는 300×168이고, 리블리(150px)는 가로 75~225, 세로 18~168에 서 있다.
 * 좁은 카드(비교 화면)에서도 잘리지 않게 소품은 가로 40~260 안에 둔다.
 */
export const PICTURE_W = 300;
export const PICTURE_H = 168;

const SCENE_LABEL: Record<DiaryScene, string> = {
  feed: "먹이를 받은 장면",
  shower: "비구름 아래에서 샤워하는 장면",
  poop: "보석을 싼 장면",
  pet: "쓰다듬어 주는 장면",
  play: "공놀이를 하는 장면",
  decorate: "새 꽃이 놓인 장면",
  nap: "잠드는 장면",
  park: "공원에서 다른 리블리를 만난 장면",
  alone: "혼자 기다리는 장면",
};

const shadow = (x: number, y: number, rx: number) => <ellipse cx={x} cy={y} rx={rx} ry={rx * 0.22} fill="#3a4a3a" opacity="0.14" />;

function Ladybug({ x, y, r = 0 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      {shadow(x, y + 8, 11)}
      <g transform={`translate(${x} ${y}) rotate(${r})`}>
        <path d="M-12 -3 q-4 -3 -3 -7 M-11 1 q-5 0 -6 -3" stroke="#3b2a2a" strokeWidth="1" fill="none" strokeLinecap="round" />
        <circle cx="-8" cy="-1" r="4.6" fill="#3b2a2a" />
        <ellipse rx="10" ry="8" fill="#e8504a" stroke="#8f2b2b" strokeWidth="1" />
        <path d="M0 -8 V8" stroke="#8f2b2b" strokeWidth="1" />
        <circle cx="-3.5" cy="-3" r="1.8" fill="#3b2a2a" />
        <circle cx="4" cy="-2.6" r="1.8" fill="#3b2a2a" />
        <circle cx="-2.5" cy="3.4" r="1.6" fill="#3b2a2a" />
        <circle cx="4.6" cy="3" r="1.6" fill="#3b2a2a" />
        <ellipse cx="2" cy="-5.2" rx="4.4" ry="1.4" fill="#fff" opacity="0.5" />
      </g>
    </g>
  );
}

const heart = (x: number, y: number, s: number, fill: string) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 4 C-8 -3 -4 -9 0 -4 C4 -9 8 -3 0 4 Z" fill={fill} />
);

const sparkle = (x: number, y: number, s: number, fill = "#fff") => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z" fill={fill} />
);

const LADYBUG_SPOTS: [number, number, number][] = [
  [72, 146, -12],
  [98, 157, 14],
  [46, 155, -30],
];

function draw(scene: DiaryScene, count: number): ReactNode {
  switch (scene) {
    case "feed":
      // 먹이는 무당벌레. 그날 준 마릿수만큼 (최대 3마리)
      return LADYBUG_SPOTS.slice(0, Math.max(1, Math.min(3, count))).map(([x, y, r]) => <Ladybug key={x} x={x} y={y} r={r} />);

    case "shower":
      return (
        <>
          <g fill="#7cc3e8" opacity="0.9">
            {[
              [110, 44],
              [128, 36],
              [172, 36],
              [190, 44],
              [98, 70],
              [202, 72],
              [92, 100],
              [208, 102],
            ].map(([x, y]) => (
              <path key={`${x}-${y}`} transform={`translate(${x} ${y})`} d="M0 -5 Q4 2 0 5 Q-4 2 0 -5 Z" />
            ))}
          </g>
          {/* 비구름: 테두리용 큰 원 위에 밝은 원을 겹친다 */}
          {[
            { fill: "#9fb4cc", grow: 1.3 },
            { fill: "#eef3f9", grow: 0 },
          ].map(({ fill, grow }) => (
            <g key={fill} fill={fill} transform="translate(0 6)">
              <circle cx="122" cy="20" r={11 + grow} />
              <circle cx="139" cy="12" r={14 + grow} />
              <circle cx="160" cy="11" r={15 + grow} />
              <circle cx="178" cy="19" r={11 + grow} />
              <rect x={116 - grow} y={17} width={68 + grow * 2} height={14 + grow} rx="7" />
            </g>
          ))}
          <ellipse cx="146" cy="15" rx="12" ry="4" fill="#fff" opacity="0.9" />
        </>
      );

    case "poop":
      // 리블리는 똥 대신 보석을 싼다
      return (
        <>
          {shadow(238, 157, 11)}
          <g transform="translate(238 146)">
            <path d="M-10 -3 L-5 -10 H5 L10 -3 L0 10 Z" fill="#8fd3ff" stroke="#3f8fc9" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M-10 -3 H10 M-5 -10 L-2.5 -3 L0 10 L2.5 -3 L5 -10" stroke="#3f8fc9" strokeWidth="0.8" fill="none" strokeLinejoin="round" />
            <path d="M-5 -10 H5 L2.5 -3 H-2.5 Z" fill="#d9f1ff" />
          </g>
          {sparkle(254, 130, 1)}
          {sparkle(224, 128, 0.7)}
          {sparkle(256, 152, 0.55)}
        </>
      );

    case "pet":
      // 위에서 내려와 머리를 쓰다듬는 손
      return (
        <>
          <g transform="translate(178 50) rotate(28)">
            <path d="M-11 -70 H11 V-24 H-11 Z" fill="#fffaf0" stroke="#c9a76a" strokeWidth="1.1" />
            <rect x="-13" y="-28" width="26" height="8" rx="3" fill="#f1d9a0" stroke="#c9a76a" strokeWidth="1.1" />
            <ellipse cx="-14" cy="-8" rx="5" ry="8" fill="#ffe2cc" stroke="#c58f6b" strokeWidth="1.1" transform="rotate(24 -14 -8)" />
            {[-12, -5.6, 0.8, 7.2].map((x, i) => (
              <rect key={x} x={x} y="-2" width="6" height={[12, 15, 15, 12][i]} rx="3" fill="#ffe2cc" stroke="#c58f6b" strokeWidth="1.1" />
            ))}
            <ellipse cx="0" cy="-9" rx="13" ry="12" fill="#ffe2cc" stroke="#c58f6b" strokeWidth="1.1" />
            <path d="M-12 -2 H13" stroke="#ffe2cc" strokeWidth="3" />
          </g>
          {heart(84, 52, 1.1, "#ff8fab")}
          {heart(70, 72, 0.75, "#ffb3c5")}
          <path d="M196 84 q6 4 5 11 M205 78 q8 6 6 15" stroke="#c9a76a" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.7" />
        </>
      );

    case "play":
      return (
        <>
          {shadow(66, 160, 13)}
          <g transform="translate(66 146)">
            <circle r="12" fill="#ffd66b" stroke="#c9892c" strokeWidth="1.1" />
            <path d="M-11 -4 Q0 5 11 -4" stroke="#ff8fab" strokeWidth="3.4" fill="none" />
            <path d="M-8 8 Q0 2 8 8" stroke="#7cc3e8" strokeWidth="2.6" fill="none" />
            <ellipse cx="-4" cy="-7" rx="4" ry="1.6" fill="#fff" opacity="0.7" />
          </g>
          <path d="M44 132 q-7 8 -5 18 M36 140 q-4 6 -3 12" stroke="#c9892c" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.6" />
        </>
      );

    case "decorate":
      return (
        <>
          {shadow(64, 162, 13)}
          <g transform="translate(64 146)">
            <path d="M0 0 V-22" stroke="#5c9a4c" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M0 -8 C-10 -14 -14 -6 -14 -6 C-8 0 -2 -2 0 -8 Z" fill="#9edb86" stroke="#5c9a4c" strokeWidth="0.9" />
            <path d="M0 -12 C9 -18 13 -11 13 -11 C8 -5 2 -7 0 -12 Z" fill="#c4ecaa" stroke="#5c9a4c" strokeWidth="0.9" />
            <g transform="translate(0 -27)">
              {[0, 72, 144, 216, 288].map((r) => (
                <ellipse key={r} cx="0" cy="-6.5" rx="4.6" ry="6.4" fill="#ffb3c5" stroke="#e0708a" strokeWidth="0.9" transform={`rotate(${r})`} />
              ))}
              <circle r="3.6" fill="#ffd66b" stroke="#d9a94a" strokeWidth="0.8" />
            </g>
            <path d="M-11 0 H11 L8 15 H-8 Z" fill="#d98b5a" stroke="#9c5a33" strokeWidth="1.1" strokeLinejoin="round" />
            <rect x="-13" y="-3" width="26" height="6" rx="2.5" fill="#e6a473" stroke="#9c5a33" strokeWidth="1.1" />
          </g>
          {sparkle(84, 112, 0.9)}
          {sparkle(46, 122, 0.6)}
        </>
      );

    case "nap":
      return (
        <>
          <path transform="translate(68 24)" d="M2 -13 A13 13 0 1 0 13 6 A10 10 0 0 1 2 -13 Z" fill="#ffe38a" stroke="#d9a94a" strokeWidth="1.1" strokeLinejoin="round" />
          {sparkle(52, 50, 0.7, "#fff3c2")}
          {sparkle(112, 14, 0.5, "#fff3c2")}
          {sparkle(236, 44, 0.6, "#fff3c2")}
          <g fill="#7f8fc9" fontWeight="bold" fontFamily="sans-serif">
            <text x="196" y="66" fontSize="11">
              z
            </text>
            <text x="206" y="52" fontSize="14">
              z
            </text>
            <text x="218" y="35" fontSize="18">
              Z
            </text>
          </g>
        </>
      );

    case "park":
      // 공원: 친구 리블리는 카드가 따로 그리고, 여기서는 나무와 (통한 만큼) 하트를 그린다
      return (
        <>
          {shadow(248, 160, 16)}
          <rect x="244" y="122" width="8" height="38" rx="3" fill="#b0855a" stroke="#7d5a38" strokeWidth="1" />
          <circle cx="236" cy="112" r="15" fill="#9edb86" stroke="#5c9a4c" strokeWidth="1" />
          <circle cx="258" cy="112" r="14" fill="#9edb86" stroke="#5c9a4c" strokeWidth="1" />
          <circle cx="247" cy="98" r="17" fill="#b5e59a" stroke="#5c9a4c" strokeWidth="1" />
          <circle cx="247" cy="110" r="13" fill="#b5e59a" />
          {count >= 1 && heart(58, 72, 1.1, "#ff8fab")}
          {count >= 2 && heart(74, 56, 0.8, "#ffb3c5")}
        </>
      );

    case "alone":
      // 아무도 오지 않은 날: 빈 그릇과 말줄임표
      return (
        <>
          {shadow(64, 158, 18)}
          <ellipse cx="64" cy="152" rx="17" ry="6" fill="#efe6d6" stroke="#b89b72" strokeWidth="1.1" />
          <ellipse cx="64" cy="151" rx="12" ry="3.6" fill="#dccdb4" />
          <circle cx="204" cy="74" r="2.2" fill="#fff" stroke="#b8a98f" strokeWidth="0.8" />
          <circle cx="213" cy="65" r="3.2" fill="#fff" stroke="#b8a98f" strokeWidth="0.8" />
          <rect x="218" y="36" width="40" height="22" rx="11" fill="#fff" stroke="#b8a98f" strokeWidth="1" />
          {[229, 238, 247].map((x) => (
            <circle key={x} cx={x} cy="47" r="2" fill="#a8906f" />
          ))}
          <path transform="translate(52 96) rotate(-24)" d="M0 0 C6 -8 16 -6 18 0 C12 6 4 6 0 0 Z" fill="#c9b27a" stroke="#a08a55" strokeWidth="0.8" />
        </>
      );
  }
}

/** 리블리 위에 겹쳐 그리는 장면 소품 층 */
export function SceneProps({ scene, count = 1 }: { scene: DiaryScene; count?: number }) {
  return (
    <svg
      viewBox={`0 0 ${PICTURE_W} ${PICTURE_H}`}
      preserveAspectRatio="xMidYMax meet"
      className="props-in pointer-events-none absolute inset-0 h-full w-full"
      role="img"
      aria-label={SCENE_LABEL[scene]}
    >
      {draw(scene, count)}
    </svg>
  );
}
