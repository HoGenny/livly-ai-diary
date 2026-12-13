"use client";

import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { MOOD_EMOJI, TRAIT_LABEL, moodHistory, type Livly, type MoodPoint } from "@/lib/livly";

/** 한 화면에 보여 줄 날 수 (모바일 폭에서 눈금 글자가 겹치지 않는 범위) */
const MAX_DAYS = 7;
const LEVEL_LABEL: Record<number, string> = { 1: "낮음", 3: "보통", 5: "높음" };

/** 일차별 기분 그래프: 일지에 적힌 기분의 높낮이와, 그날 가장 많이 오른 성격을 함께 보여 준다. */
export function MoodChart({ livly, color, height = 190 }: { livly: Livly; color: string; height?: number }) {
  const all = moodHistory(livly);
  if (all.length === 0) {
    return <p className="py-6 text-center text-xs text-[#a8906f]">아직 일지가 없어요. 하루를 마감하면 기분이 기록돼요.</p>;
  }
  const points = all.slice(-MAX_DAYS);
  const byDay = new Map(points.map((p) => [p.day, p]));
  const first = points[0].day;
  const last = points[points.length - 1].day;
  // 가장 높은 날은 같으면 최근 날, 가장 낮은 날은 같으면 처음 바닥을 친 날
  const high = points.reduce((a, b) => (b.level >= a.level ? b : a));
  const low = points.reduce((a, b) => (b.level < a.level ? b : a));

  return (
    <div>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={points} margin={{ top: 16, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#efe5d4" />
          {points
            .filter((p) => p.absent)
            .map((p) => (
              <ReferenceArea key={p.day} x1={p.day - 0.5} x2={p.day + 0.5} fill="#fde7df" fillOpacity={0.7} stroke="none" />
            ))}
          <XAxis
            type="number"
            dataKey="day"
            domain={[first - 0.5, last + 0.5]}
            ticks={points.map((p) => p.day)}
            interval={0}
            height={32}
            tickLine={false}
            axisLine={{ stroke: "#e6d6bb" }}
            tick={({ x, y, payload }: { x?: number | string; y?: number | string; payload?: { value: number } }) => {
              const p = payload ? byDay.get(payload.value) : undefined;
              return (
                <g transform={`translate(${Number(x)},${Number(y)})`}>
                  <text y={11} textAnchor="middle" fontSize={10} fill="#8a6b45">
                    {payload?.value}일
                  </text>
                  {p?.rise && (
                    <text y={23} textAnchor="middle" fontSize={9} fill={p.absent ? "#a0502e" : "#a8906f"}>
                      {TRAIT_LABEL[p.rise.trait]}+{p.rise.delta}
                    </text>
                  )}
                </g>
              );
            }}
          />
          <YAxis
            domain={[0.5, 5.5]}
            ticks={[1, 3, 5]}
            width={32}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#a8906f", fontSize: 10 }}
            tickFormatter={(v: number) => LEVEL_LABEL[v] ?? ""}
          />
          <Line
            dataKey="level"
            type="monotone"
            stroke={color}
            strokeWidth={2}
            isAnimationActive={false}
            dot={({ cx, cy, payload }: { cx?: number; cy?: number; payload?: MoodPoint }) => {
              if (cx == null || cy == null || !payload) return <g key="empty" />;
              return (
                <g key={payload.day}>
                  <circle cx={cx} cy={cy} r={10} fill="#fff" stroke={color} strokeWidth={1.5} />
                  <text x={cx} y={cy + 4} textAnchor="middle" fontSize={11}>
                    {MOOD_EMOJI[payload.mood]}
                  </text>
                </g>
              );
            }}
          />
        </LineChart>
      </ResponsiveContainer>
      <ul className="mt-1 flex flex-col gap-0.5 text-[11px] leading-5 text-[#6b5640]">
        <Extreme mark="▲ 기분이 가장 높은 날" p={high} />
        {low.day !== high.day && <Extreme mark="▼ 기분이 가장 낮은 날" p={low} />}
      </ul>
    </div>
  );
}

function Extreme({ mark, p }: { mark: string; p: MoodPoint }) {
  return (
    <li>
      <span className="text-[#a8906f]">{mark}</span> {p.day}일차 {MOOD_EMOJI[p.mood]}
      {p.mood}
      {p.absent && <span className="text-[#a0502e]"> · 미접속</span>}
      {p.rise && (
        <>
          {" "}
          → <b>{TRAIT_LABEL[p.rise.trait]} +{p.rise.delta}</b>
        </>
      )}
    </li>
  );
}
