import { PICTURE_W, SceneProps } from "./DiaryPicture";
import { LivlyCharacter } from "./LivlyCharacter";
import { MOOD_EMOJI, TRAIT_LABEL, type Diary, type Livly } from "@/lib/livly";

const SOURCE_LABEL: Record<Diary["source"], string> = {
  seed: "미리 생성",
  ai: "AI 생성",
  local: "규칙 기반",
};

const WEATHER_ICON: Record<string, string> = {
  맑음: "☀",
  "구름 조금": "⛅",
  "바람 부는 날": "🍃",
  비: "☂",
  흐림: "☁",
  보슬비: "☂",
  눈: "❄",
};

function skyFor(weather: string) {
  if (weather.includes("비")) return "linear-gradient(#b9d3e6, #dfeaf2 55%, #f3f6f8)";
  if (weather === "흐림") return "linear-gradient(#cfd6de, #e8ecef 55%, #f6f7f8)";
  if (weather === "눈") return "linear-gradient(#bfe6ea, #e7f6f7 55%, #ffffff)";
  return "linear-gradient(#a9e3dc, #dff4ee 55%, #fbfaf0)";
}

/** 연금술사의 관찰 노트: 앱 공지 카드처럼 금테 프레임 + 날짜 리본 */
export function DiaryCard({
  diary,
  livly,
  compact = false,
}: {
  diary: Diary;
  livly: Pick<Livly, "id" | "name" | "color" | "accent">;
  compact?: boolean;
}) {
  const size = compact ? 108 : 150;
  return (
    <article className="gold-frame">
      <div className="gold-inner">
        {/* 그림 영역 */}
        <div className={`relative overflow-hidden ${compact ? "h-[120px]" : "h-[168px]"}`} style={{ background: skyFor(diary.weather) }}>
          <div className="card-sparkle pointer-events-none absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 h-[38%] rounded-t-[50%] bg-white/80" />
          <span className="absolute left-3 top-3 rounded-full bg-white/75 px-2 py-0.5 text-[10px] text-[#b08540]">
            {SOURCE_LABEL[diary.source]}
          </span>
          {/* 그림일기: 리블리와 그날의 중심 장면 소품을 같은 틀 안에 겹쳐 그린다 */}
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2" style={{ width: (size * PICTURE_W) / 150 }}>
            <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2">
              <LivlyCharacter artId={livly.id} color={livly.color} accent={livly.accent} mood={diary.mood} size={size} bob={false} />
            </div>
            {/* 공원에서 만난 친구 (리블리 왼쪽 앞에 작게) */}
            {diary.scene === "park" && diary.friend && (
              <div className="absolute bottom-0 flex" style={{ left: "5%" }}>
                <LivlyCharacter color={diary.friend.color} accent={diary.friend.accent} mood={diary.friend.shared ? "행복" : "평온"} size={size * 0.56} bob={false} />
              </div>
            )}
            {diary.scene && (
              <SceneProps scene={diary.scene} count={diary.scene === "park" ? (diary.friend?.shared ?? 0) : diary.sceneCount} />
            )}
          </div>
          <div className="date-ribbon absolute right-3 top-0">
            <span className="text-[9px] tracking-widest">DAY</span>
            <span className="font-latin text-[30px] leading-none">{diary.day}</span>
            <span className="my-0.5 h-1 w-1 rounded-full bg-white" />
            <span className="text-[13px] leading-none">{WEATHER_ICON[diary.weather] ?? "☀"}</span>
          </div>
        </div>

        {/* 글 영역 */}
        <div className="px-4 pb-4 pt-2 text-center">
          <p className="font-latin gold-text text-[26px] leading-tight">Field Note</p>
          <h3 className="font-game text-[19px] leading-snug text-[#c9892c]">{diary.title}</h3>
          <p className="mt-0.5 text-[12px] italic text-[#c9963a]">
            관찰 대상: {livly.name} · {diary.weather} · 기분 {MOOD_EMOJI[diary.mood]} {diary.mood}
          </p>
          <div className="gold-rule my-2.5" />
          <p className="text-[13.5px] leading-[1.85] text-[#b0742a]">{diary.body}</p>
          <p className="mt-3 rounded-full bg-[#fff6e2] px-3 py-1.5 text-[12.5px] text-[#a9702a]">
            💭 “{diary.inner}”
          </p>
          <div className="mt-2.5 flex flex-wrap justify-center gap-1.5 text-[11px]">
            {diary.topTraits.map((t) => (
              <span key={t} className="rounded-full border border-[#e9cf95] bg-white px-2.5 py-0.5 text-[#b8914f]">
                #{TRAIT_LABEL[t]}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
