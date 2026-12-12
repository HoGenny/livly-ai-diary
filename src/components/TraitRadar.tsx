"use client";

import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { TRAIT_KEYS, TRAIT_LABEL, type Traits } from "@/lib/livly";

export function TraitRadar({
  traits,
  color,
  height = 240,
  compact = false,
}: {
  traits: Traits;
  color: string;
  height?: number;
  compact?: boolean;
}) {
  const data = TRAIT_KEYS.map((k) => ({
    trait: compact ? TRAIT_LABEL[k] : `${TRAIT_LABEL[k]} ${traits[k]}`,
    value: traits[k],
  }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius={compact ? "62%" : "70%"}>
        <PolarGrid stroke="#e6d6bb" />
        <PolarAngleAxis dataKey="trait" tick={{ fill: "#8a6b45", fontSize: compact ? 10 : 12 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Radar dataKey="value" stroke={color} strokeWidth={2} fill={color} fillOpacity={0.4} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
