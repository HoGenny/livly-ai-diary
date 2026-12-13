"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { DiaryCard } from "./DiaryCard";
import { IconBook, IconCare, IconClose, IconGrid, IconPaw, IconRadar, IconScale, IconScroll } from "./Icons";
import { LivlyCharacter } from "./LivlyCharacter";
import { HOME, Scene, clampToIsland, type Point, type Poop } from "./Scene";
import { MoodChart } from "./MoodChart";
import { TraitRadar } from "./TraitRadar";
import {
  ACTION_KEYS,
  ACTIONS,
  BUBBLE,
  EXP_PER_LEVEL,
  PARK_GUESTS,
  TRAIT_KEYS,
  TRAIT_LABEL,
  computeStatus,
  computeTraits,
  parkGemBonus,
  parkMeetOf,
  sharedTraits,
  topTraits,
  weatherForDay,
  type ActionKey,
  type Diary,
  type Livly,
  type Mood,
  type ParkMeet,
} from "@/lib/livly";
import { josa } from "@/lib/localDiary";
import { useHydrated, useLivly } from "@/lib/store";

type Panel = null | "diary" | "compare" | "report" | "menu" | "livly" | "park";

const WEATHER_EMOJI: Record<string, string> = {
  맑음: "☀️",
  "구름 조금": "⛅",
  "바람 부는 날": "🍃",
  비: "🌧️",
  흐림: "☁️",
  보슬비: "🌦️",
  눈: "❄️",
};

const MOOD_BY_ACTION: Record<ActionKey, Mood> = {
  feed: "행복",
  shower: "신남",
  poop: "평온",
  pet: "행복",
  play: "신남",
  decorate: "궁금",
  nap: "나른함",
  park: "신남",
};
const DAILY_GOAL = 5; // HUD 링: 하루 돌봄 목표

export default function App() {
  const hydrated = useHydrated();
  return (
    <div className="stage flex min-h-dvh items-center justify-center">
      <div className="phone relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-white sm:h-[min(900px,96dvh)] sm:rounded-[38px] sm:shadow-2xl">
        {hydrated ? <Game /> : <div className="m-auto text-sm text-white/80">섬으로 가는 중…</div>}
      </div>
    </div>
  );
}

function Game() {
  const livlys = useLivly((s) => s.livlys);
  const activeId = useLivly((s) => s.activeId);
  const care = useLivly((s) => s.care);
  const undo = useLivly((s) => s.undo);
  const endDay = useLivly((s) => s.endDay);
  const generating = useLivly((s) => s.generating);
  const lastError = useLivly((s) => s.lastError);

  const [panel, setPanel] = useState<Panel>(null);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [newDiary, setNewDiary] = useState<Diary | null>(null);
  const [unseen, setUnseen] = useState(false);
  const [pops, setPops] = useState<{ id: number; emoji: string; x: number }[]>([]);
  const popSeq = useRef(0);

  const addGems = useLivly((s) => s.addGems);
  const gems = useLivly((s) => s.gems);

  const livly = livlys[activeId];
  const status = useMemo(() => computeStatus(livly.baseTraits, livly.logs, livly.day), [livly]);
  const traits = status.traits;
  const top = topTraits(traits);
  const todayLogs = livly.logs.filter((l) => l.day === livly.day);
  const weather = weatherForDay(livly.day);

  // 섬 위 위치·똥·샤워 (화면 연출용, 저장하지 않음)
  const [posMap, setPosMap] = useState<Record<string, Point>>({});
  const [poopMap, setPoopMap] = useState<Record<string, Poop[]>>({});
  const [shower, setShower] = useState(false);
  const [react, setReact] = useState<{ id: number; action: ActionKey } | null>(null);
  const [levelFx, setLevelFx] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [extraPills, setExtraPills] = useState(false);
  const pos = posMap[livly.id] ?? HOME;
  const poops = poopMap[livly.id] ?? [];

  const hungry = status.satiety < 20;
  const smelly = status.smell >= 60;
  const last = todayLogs[todayLogs.length - 1];
  const mood: Mood = generating
    ? "궁금"
    : shower
      ? "신남"
      : hungry
        ? "배고픔"
        : smelly
          ? "시무룩"
          : last
            ? MOOD_BY_ACTION[last.action]
            : top[0] === "lazy"
              ? "나른함"
              : "평온";
  const lines = BUBBLE[top[0]];
  const bubble = generating
    ? "오늘 일지 쓰는 중이야? 잘 써 줘!"
    : hungry
      ? "배고파… 먹이 줘!"
      : smelly
        ? "몸이 근질근질해… 샤워하고 싶어"
        : poops.length > 0
          ? "보석 쌌어! 얼른 주워 가~"
          : lines[(livly.logs.length + livly.day) % lines.length];

  const pop = (emoji: string) => {
    const id = ++popSeq.current;
    setPops((p) => [...p, { id, emoji, x: ((id * 37) % 60) - 10 }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 1100);
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 2000);
  };

  const onCare = (action: ActionKey, meet?: ParkMeet) => {
    // 공원은 만날 친구를 고르는 화면을 먼저 연다 (하루 한 번)
    if (action === "park" && !meet) {
      if (parkMeetOf(livly.logs, livly.day)) showToast("공원은 하루에 한 번만 갈 수 있어요");
      else setPanel("park");
      return;
    }
    const blocked = care(action, meet);
    if (blocked) {
      showToast(blocked);
      return;
    }
    pop(ACTIONS[action].emoji);
    // 돌봄을 받으면 리블리가 잠깐 반응 동작을 한다
    const reactId = ++popSeq.current;
    setReact({ id: reactId, action });
    setTimeout(() => setReact((r) => (r?.id === reactId ? null : r)), 900);
    // 경험치가 레벨 경계를 넘으면 레벨 업 연출
    if (Math.floor((status.exp + ACTIONS[action].exp) / EXP_PER_LEVEL) > Math.floor(status.exp / EXP_PER_LEVEL)) {
      setTimeout(() => pop(`⭐Lv.${status.level + 1}`), 350);
      setLevelFx(true);
      setTimeout(() => setLevelFx(false), 1600);
    }
    if (meet) {
      const n = meet.shared.length;
      const who = `${meet.name}${josa(meet.name, "이랑", "랑")}`;
      showToast(
        n > 0
          ? `${who} ${meet.shared.map((t) => TRAIT_LABEL[t]).join("·")}끼리 통했어요! 오늘 /똥 보석 +${n}`
          : `${who}은 성격이 달라 조금 서먹했어요. (보석 보너스 없음)`,
      );
    }
    if (action === "shower") {
      setShower(true);
      setTimeout(() => setShower(false), 2600);
    }
    if (action === "poop") {
      const id = ++popSeq.current;
      const spot = clampToIsland({ x: pos.x + (id % 2 ? 52 : -52), y: pos.y + 8 });
      // 공원에서 성격이 통한 친구를 만난 날은 보석이 더 나온다
      const bonus = parkGemBonus(livly.logs, livly.day);
      setPoopMap((m) => ({ ...m, [livly.id]: [...(m[livly.id] ?? []), { id, ...spot, gems: 1 + (id % 3) + bonus }] }));
      if (bonus > 0) showToast(`공원에서 마음이 통한 덕분에 보석 +${bonus}!`);
    }
  };

  const onCleanPoop = (id: number) => {
    const p = poops.find((x) => x.id === id);
    if (!p) return;
    setPoopMap((m) => ({ ...m, [livly.id]: (m[livly.id] ?? []).filter((x) => x.id !== id) }));
    addGems(p.gems);
    pop(`💎+${p.gems}`);
  };

  const onEndDay = async () => {
    const d = await endDay();
    if (d) {
      setNewDiary(d);
      setUnseen(true);
    }
  };

  // 한 줄에 4개만: 기본 돌봄(/먹이 /샤워 /똥 /쓰다듬기), 나머지는 ⋯ 로 바꿔 보기
  const pillKeys: ActionKey[] = extraPills ? ["play", "decorate", "nap", "park"] : ["feed", "shower", "poop", "pet"];
  const cmdPills = (
    <div className="flex items-center gap-1 px-2.5">
      {pillKeys.map((a) => (
        <button key={a} disabled={generating} onClick={() => onCare(a)} className="cmd-pill min-w-0 flex-auto justify-center">
          <span className="text-[13px]">{ACTIONS[a].emoji}</span>/{ACTIONS[a].label}
        </button>
      ))}
      <button
        onClick={() => setExtraPills((v) => !v)}
        className="cmd-pill h-[34px] w-[34px] shrink-0 justify-center !p-0 text-[15px]"
        aria-label={extraPills ? "기본 돌봄 보기" : "다른 돌봄 보기"}
      >
        {extraPills ? "↩" : "⋯"}
      </button>
    </div>
  );

  const openDiary = () => {
    setUnseen(false);
    setPanel("diary");
  };

  return (
    <>
      {/* ── 상단 소식 띠 ─────────────────────── */}
      <div className="relative z-20 h-7 shrink-0 overflow-hidden bg-[#4a1f17] text-[12.5px] leading-7 text-[#f3dfb8]">
        <p className="ticker whitespace-nowrap">
          관찰 연구소 소식: 하루를 마감하면 AI가 {livly.name}의 관찰일지를 써 줘요. 돌봄 방식에 따라 성격이 달라지니 매일 들러 주세요!
        </p>
      </div>

      {/* ── 섬 화면 ─────────────────────────── */}
      <div className="relative min-h-0 flex-1">
        <Scene
          livly={livly}
          mood={mood}
          weather={weather}
          bubble={bubble}
          pops={pops}
          onPostBox={openDiary}
          raised={sheetOpen}
          pos={pos}
          onMove={(p) => setPosMap((m) => ({ ...m, [livly.id]: p }))}
          onTapLivly={() => onCare("pet")}
          shower={shower}
          poops={poops}
          onCleanPoop={onCleanPoop}
          react={react}
        />

        {/* 안내 상자 (튜토리얼 대화창 모양) */}
        {toast && (
          <div className="toast-in absolute left-1/2 top-[86px] z-20 w-[88%] -translate-x-1/2 rounded-xl bg-white px-4 pb-5 pt-3 text-[14px] text-[#3a2a1a] shadow-[0_4px_16px_rgba(0,0,0,0.15)]">
            {toast}
            <span className="absolute bottom-1.5 right-3 text-[11px] text-[#c49a52]">▼</span>
          </div>
        )}

        {/* 상단 HUD */}
        <div className="absolute inset-x-0 top-0 flex items-start gap-2 px-3 pt-3">
          <button onClick={() => setPanel("livly")} className="hud-pill flex shrink-0 items-center gap-2 py-1 pl-1 pr-3">
            <div className={levelFx ? "level-up" : undefined}>
              <LvRing level={status.level} progress={status.expPct / 100} />
            </div>
            <div className="text-left">
              <p className="font-game text-[15px] leading-tight text-[#5a4632]">{livly.name}</p>
              <div className="relative mt-0.5 h-[16px] w-[104px] overflow-hidden rounded-full bg-[#f1e6d2] text-[10px] leading-[16px] sm:w-[120px]">
                <div className="bar-fill absolute inset-y-0 left-0 transition-all duration-500" style={{ width: `${Math.max(42, traits[top[0]])}%` }} />
                <span className="absolute left-2 font-bold text-white">{TRAIT_LABEL[top[0]]}</span>
                <span className="absolute right-2 text-[#6b4a22]">{traits[top[0]]}</span>
              </div>
            </div>
          </button>
          <div className="ml-auto flex flex-col items-end gap-1.5">
            <div className="flex gap-1.5">
              <span className="hud-pill flex items-center gap-1.5 whitespace-nowrap py-1 pl-2 pr-1 text-sm">
                💎 <b className="font-game min-w-7 text-right text-[#5a4632]">{gems}</b>
                <button onClick={() => showToast("리블리는 똥 대신 보석을 싸요! /똥을 누르고 섬에 떨어진 보석을 주워 보세요.")} className="hud-plus" aria-label="보석 안내">
                  +
                </button>
              </span>
              <span className="hud-pill flex items-center gap-1.5 whitespace-nowrap py-1 pl-2 pr-1 text-sm">
                📖 <b className="font-game min-w-5 text-right text-[#5a4632]">{livly.diaries.length}</b>
                <button onClick={openDiary} className="hud-plus" aria-label="관찰일지 열기">
                  +
                </button>
              </span>
            </div>
            <span className="whitespace-nowrap rounded-full bg-[#ffe1e6]/95 px-3 py-0.5 text-[12px] text-[#b3475b] shadow-sm">
              {livly.day}일차 · {WEATHER_EMOJI[weather] ?? "🌤️"} {weather} · 돌봄 {todayLogs.length}회
            </span>
          </div>
        </div>

        {/* 오른쪽 둥근 버튼 */}
        <div className="absolute right-0 top-[92px] flex flex-col gap-3 pr-2.5">
          <SideButton label="NOTE" onClick={openDiary} dot={unseen}>
            <IconScroll className="h-6 w-6" />
          </SideButton>
          <SideButton label="성격" onClick={() => setPanel("report")}>
            <IconRadar className="h-6 w-6" />
          </SideButton>
          <SideButton label="비교" onClick={() => setPanel("compare")}>
            <IconScale className="h-6 w-6" />
          </SideButton>
        </div>

        {/* 돌봄 명령 버튼 (시트가 닫혀 있을 때) */}
        {!sheetOpen && <div className="absolute inset-x-0 bottom-3">{cmdPills}</div>}

        {/* ── 하단 BIO-RECORD 시트 (섬 위에 겹침) ── */}
        {sheetOpen && (
          <section className="sheet-red sheet-up absolute inset-x-0 bottom-0 z-10 rounded-t-[26px] px-4 pb-2.5 pt-2.5">
            <div className="absolute inset-x-0 bottom-full mb-2">{cmdPills}</div>
            <header className="mb-2 flex items-center gap-2">
              <button onClick={() => setSheetOpen(false)} className="gold-disc h-11 w-11" aria-label="닫기">
                <IconClose className="h-6 w-6" />
              </button>
              <h2 className="font-game flex-1 text-center text-[22px] tracking-[0.12em] text-[#d9a04a]">BIO-RECORD</h2>
              <button onClick={openDiary} className="gold-disc relative h-11 w-11" aria-label="관찰일지">
                <IconBook className="h-6 w-6" />
                {unseen && <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-[#6e1414] bg-[#ef4444]" />}
              </button>
              <button onClick={() => setPanel("report")} className="gold-disc h-11 w-11" aria-label="성격 리포트">
                <IconRadar className="h-6 w-6" />
              </button>
            </header>

            <div className="flex gap-3.5">
              <div className="thumb-red flex h-[96px] w-[96px] shrink-0 items-end justify-center overflow-hidden rounded-lg">
                <LivlyCharacter artId={livly.id} color={livly.color} accent={livly.accent} mood={mood} size={90} bob={false} />
              </div>
              <div className="min-w-0 flex-1 text-[13px] text-[#d9a04a]">
                <div className="flex justify-between">
                  <p>
                    이름: <span className="text-white">{livly.name}</span>
                  </p>
                  <p className="text-[12px]">{livly.day}일차</p>
                </div>
                <div className="flex justify-between">
                  <p>
                    레벨: <span className="text-white">{status.level}</span>
                  </p>
                  <p className="text-[12px]">{status.exp} EXP</p>
                </div>
                <div className="my-1 border-t-2 border-dotted border-[#9a4a3a]" />
                <div className="flex flex-col gap-[4px]">
                  <StatBar label="경험치" value={status.expPct} />
                  <StatBar label="포만도" value={status.satiety} warn={status.satiety < 20} />
                  <StatBar label="냄새" value={status.smell} warn={status.smell >= 60} />
                </div>
              </div>
            </div>

            {more && (
              <div className="mt-2 rounded-lg bg-[#5a0f0f] px-3 py-2">
                <p className="mb-1 text-[12px] text-[#d9a04a]">성격 · 돌봄 방식과 포만도·냄새가 쌓여 만들어져요</p>
                <div className="grid grid-cols-2 gap-x-3 gap-y-[4px]">
                  {TRAIT_KEYS.map((k) => (
                    <StatBar key={k} label={TRAIT_LABEL[k]} value={traits[k]} />
                  ))}
                </div>
              </div>
            )}

            <div className="mt-2.5 flex items-center gap-2">
              <div className="no-scrollbar flex min-h-[26px] flex-1 items-center gap-1 overflow-x-auto">
                {todayLogs.length === 0 ? (
                  <span className="text-[11px] leading-tight text-[#d9a04a]/80">
                    오늘 돌봄 {todayLogs.length}/{DAILY_GOAL}
                    <br />
                    돌봄 없이 마감하면 미접속
                  </span>
                ) : (
                  <>
                    {todayLogs.map((l, i) => (
                      <span key={i} className="shrink-0 rounded-full bg-[#8a2a20] px-2 py-0.5 text-[11px]">
                        {ACTIONS[l.action].emoji}
                      </span>
                    ))}
                    <button onClick={undo} disabled={generating} className="shrink-0 px-1 text-[12px] text-[#d9a04a]">
                      ↶
                    </button>
                  </>
                )}
              </div>
              <button onClick={() => setMore((v) => !v)} className="more-pill shrink-0">
                {more ? "접기 ⌃" : "더 보기 ⌄"}
              </button>
              <button onClick={onEndDay} disabled={generating} className="more-pill shrink-0">
                {generating ? "일지 쓰는 중…" : "하루 마감 ›"}
              </button>
            </div>
            {lastError && <p className="mt-1 truncate text-[10px] text-[#d9a04a]/80">ⓘ {lastError}</p>}
          </section>
        )}
      </div>

      {/* ── 하단 내비: 어느 탭을 눌러도 같은 색을 유지한다 ───────────────────────── */}
      <nav className={`relative z-10 flex shrink-0 items-stretch justify-around pb-[max(env(safe-area-inset-bottom),6px)] pt-2 bg-[#6e1414] ${sheetOpen && !panel ? "" : "shadow-[0_-2px_10px_rgba(0,0,0,0.18)]"}`}>
        <NavItem label="/돌보기" active={sheetOpen && !panel} onClick={() => { setPanel(null); setSheetOpen((v) => !v); }}>
          <IconCare className="h-7 w-7" />
        </NavItem>
        <NavItem label="/일지" dot={unseen} active={panel === "diary"} onClick={openDiary}>
          <IconBook className="h-7 w-7" />
        </NavItem>
        <NavItem label="/리블리" active={panel === "livly"} onClick={() => setPanel("livly")}>
          <IconPaw className="h-7 w-7" />
        </NavItem>
        <NavItem label="/비교" active={panel === "compare"} onClick={() => setPanel("compare")}>
          <IconScale className="h-7 w-7" />
        </NavItem>
        <NavItem label="/메뉴" active={panel === "menu"} onClick={() => setPanel("menu")}>
          <IconGrid className="h-7 w-7" />
        </NavItem>
      </nav>

      {/* ── 패널들 ───────────────────────────── */}
      {panel === "diary" && (
        <Overlay title="관찰일지" onClose={() => setPanel(null)}>
          <DiaryList livly={livly} />
        </Overlay>
      )}
      {panel === "compare" && (
        <Overlay title="두 리블리 비교" onClose={() => setPanel(null)}>
          <CompareView livlys={Object.values(livlys)} />
        </Overlay>
      )}
      {panel === "report" && (
        <Overlay title="성격 리포트" onClose={() => setPanel(null)}>
          <Report livly={livly} />
        </Overlay>
      )}
      {panel === "livly" && (
        <Overlay title="리블리 고르기" onClose={() => setPanel(null)}>
          <LivlyPicker onPicked={() => setPanel(null)} />
        </Overlay>
      )}
      {panel === "park" && (
        <Overlay title="공원" onClose={() => setPanel(null)}>
          <ParkView
            me={livly}
            others={Object.values(livlys).filter((l) => l.id !== livly.id)}
            onMeet={(meet) => {
              setPanel(null);
              onCare("park", meet);
            }}
          />
        </Overlay>
      )}
      {panel === "menu" && (
        <Overlay title="메뉴" onClose={() => setPanel(null)}>
          <Menu onDone={() => setPanel(null)} />
        </Overlay>
      )}

      {newDiary && (
        <Overlay
          title="관찰 노트"
          onClose={() => setNewDiary(null)}
          footer={
            <button
              onClick={() => {
                setNewDiary(null);
                openDiary();
              }}
              className="gold-btn mx-auto flex items-center gap-2 px-10"
            >
              일지 목록으로 이동 <span className="text-lg leading-none">›</span>
            </button>
          }
        >
          <DiaryCard diary={newDiary} livly={livly} />
        </Overlay>
      )}
    </>
  );
}

// ── 작은 UI 조각 ───────────────────────────────────────
function StatBar({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-[12px]">
      <span className="w-[42px] shrink-0 text-[#d9a04a]">{label}:</span>
      <div className="h-[10px] flex-1 overflow-hidden rounded-full bg-[#f3e6d0]/90">
        <div
          className={`h-full rounded-full transition-all duration-500 ${warn ? "bg-[#e0362b]" : "bg-gradient-to-r from-[#f7a23c] to-[#ee6418]"}`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className={`w-[30px] shrink-0 text-right text-[11px] tabular-nums ${warn ? "text-[#ff9b8f]" : "text-[#f3dfb8]"}`}>{value}%</span>
    </div>
  );
}

function LvRing({ level, progress }: { level: number; progress: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[50px] w-[50px] shrink-0">
      <svg viewBox="0 0 50 50" className="absolute inset-0 -rotate-90">
        <circle cx="25" cy="25" r={r} fill="#fff" stroke="#f3e7d3" strokeWidth="5" />
        <circle
          cx="25"
          cy="25"
          r={r}
          fill="none"
          stroke="#f39a2b"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${c * progress} ${c}`}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none text-[#5a4632]">
        <span className="text-[9px]">Lv</span>
        <span className="font-game text-[17px]">{level}</span>
      </div>
    </div>
  );
}

function SideButton({ label, onClick, children, dot }: { label: string; onClick: () => void; children: ReactNode; dot?: boolean }) {
  return (
    <button onClick={onClick} className="side-btn relative flex h-[54px] w-[54px] flex-col items-center justify-center">
      {children}
      <span className="font-game -mt-0.5 text-[9px]">{label}</span>
      {dot && <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-white bg-[#ef4444]" />}
    </button>
  );
}

function NavItem({
  label,
  onClick,
  children,
  active,
  dot,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  active?: boolean;
  dot?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex w-16 flex-col items-center gap-0.5 py-1 transition ${active ? "-translate-y-1 text-[#f08a24]" : "text-[#c9a15a]"}`}
    >
      {children}
      <span className={active ? "text-[14px] font-bold" : "text-[13px]"}>{label}</span>
      {dot && <span className="absolute right-3 top-0 h-2.5 w-2.5 rounded-full bg-[#ef4444]" />}
    </button>
  );
}

function Overlay({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/45 px-3 py-6" onClick={onClose}>
      <div className="modal diary-in flex max-h-full w-full flex-col" onClick={(e) => e.stopPropagation()}>
        <header className="relative flex h-[68px] shrink-0 items-center justify-center">
          <button onClick={onClose} className="gold-close absolute left-4 h-12 w-12" aria-label="닫기">
            <IconClose className="h-7 w-7" />
          </button>
          <h2 className="font-game text-[22px] tracking-[0.2em] text-[#c49a52]">{title}</h2>
        </header>
        <div className="modal-body min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-1">{children}</div>
        {footer && <div className="shrink-0 px-4 pb-5 pt-1">{footer}</div>}
      </div>
    </div>
  );
}

// ── 패널 내용 ──────────────────────────────────────────
function DiaryList({ livly }: { livly: Livly }) {
  const diaries = [...livly.diaries].reverse();
  if (diaries.length === 0) return <p className="text-sm text-[#8a7559]">아직 일지가 없어요.</p>;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-[#a8906f]">
        {livly.name}의 관찰일지 {diaries.length}편 · 최신순
      </p>
      {diaries.map((d) => (
        <DiaryCard key={d.day} diary={d} livly={livly} compact />
      ))}
    </div>
  );
}

function Report({ livly }: { livly: Livly }) {
  const t = computeTraits(livly.baseTraits, livly.logs, livly.day);
  const top = topTraits(t);
  return (
    <div>
      <div className="flex items-center gap-3">
        <div className="thumb flex h-20 w-20 items-end justify-center overflow-hidden rounded-xl">
          <LivlyCharacter artId={livly.id} color={livly.color} accent={livly.accent} mood="행복" size={76} bob={false} />
        </div>
        <div>
          <p className="font-game text-lg text-[#4a3826]">{livly.name}</p>
          <p className="text-xs text-[#a8906f]">
            가장 강한 성분 #{TRAIT_LABEL[top[0]]} #{TRAIT_LABEL[top[1]]}
          </p>
        </div>
      </div>
      <TraitRadar traits={t} color={livly.accent} height={260} />
      <p className="rounded-xl bg-[#f8f1e4] p-3 text-xs leading-5 text-[#6b5640]">
        돌봄 1회마다 해당 성격 +3, 아무 돌봄 없이 하루를 넘기면 느긋함 +5·다정함 −2. 관찰일지는 가장 높은 두 성분의 말투로
        쓰여요.
      </p>
      <section className="mt-4">
        <h3 className="font-game text-sm text-[#4a3826]">기분 기록</h3>
        <p className="mb-1 text-[11px] leading-4 text-[#a8906f]">
          관찰일지에 적힌 그날의 기분이에요. 날짜 아래는 그날 가장 많이 오른 성격, 색칠한 날은 미접속.
        </p>
        <MoodChart livly={livly} color={livly.accent} />
      </section>
    </div>
  );
}

function LivlyPicker({ onPicked }: { onPicked: () => void }) {
  const livlys = useLivly((s) => s.livlys);
  const activeId = useLivly((s) => s.activeId);
  const setActive = useLivly((s) => s.setActive);
  return (
    <div className="grid grid-cols-2 gap-3">
      {Object.values(livlys).map((l) => {
        const top = topTraits(computeTraits(l.baseTraits, l.logs, l.day));
        return (
          <button
            key={l.id}
            onClick={() => {
              setActive(l.id);
              onPicked();
            }}
            className={`rounded-2xl border-2 p-3 text-left transition ${l.id === activeId ? "border-[#e0a24a] bg-[#fff8ea]" : "border-[#efe5d4] bg-white"}`}
          >
            <div className="thumb mx-auto flex h-24 w-full items-end justify-center overflow-hidden rounded-xl">
              <LivlyCharacter artId={l.id} color={l.color} accent={l.accent} mood="평온" size={90} bob={false} />
            </div>
            <p className="font-game mt-2 text-[#4a3826]">{l.name}</p>
            <p className="text-[11px] text-[#a8906f]">
              {l.day}일차 · #{TRAIT_LABEL[top[0]]} #{TRAIT_LABEL[top[1]]}
            </p>
          </button>
        );
      })}
    </div>
  );
}

/** 공원: 오늘 놀러 온 리블리 중 하나를 골라 만난다. 상위 성격이 겹칠수록 그날 /똥 보석이 늘어난다. */
function ParkView({ me, others, onMeet }: { me: Livly; others: Livly[]; onMeet: (meet: ParkMeet) => void }) {
  const myTop = topTraits(computeTraits(me.baseTraits, me.logs, me.day));
  const visitors: ParkMeet[] = [
    ...others.map((l) => ({ id: l.id, name: l.name, color: l.color, accent: l.accent, top: topTraits(computeTraits(l.baseTraits, l.logs, l.day)) })),
    ...PARK_GUESTS,
  ].map((v) => ({ ...v, shared: sharedTraits(myTop, v.top) }));
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs leading-5 text-[#8a7559]">
        {me.name}의 성격은 #{TRAIT_LABEL[myTop[0]]} #{TRAIT_LABEL[myTop[1]]}. 성격이 통하는 친구를 만나면 오늘 /똥에서 보석이 더 나와요. 하루에
        한 번만 갈 수 있어요.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {visitors.map((v) => (
          <button key={v.id} onClick={() => onMeet(v)} className="rounded-2xl border-2 border-[#efe5d4] bg-white p-3 text-left transition active:scale-[0.98]">
            <div className="thumb mx-auto flex h-20 w-full items-end justify-center overflow-hidden rounded-xl">
              <LivlyCharacter artId={v.id} color={v.color} accent={v.accent} mood={v.shared.length ? "행복" : "평온"} size={76} bob={false} />
            </div>
            <p className="font-game mt-2 text-[#4a3826]">{v.name}</p>
            <p className="flex flex-wrap gap-x-1 text-[11px]">
              {v.top.map((t) => (
                <span key={t} className={v.shared.includes(t) ? "font-bold text-[#f08a24]" : "text-[#a8906f]"}>
                  #{TRAIT_LABEL[t]}
                </span>
              ))}
            </p>
            <p className={`mt-1 rounded-full px-2 py-0.5 text-center text-[11px] ${v.shared.length ? "bg-[#fff1d6] text-[#b0742a]" : "bg-[#f3f0ea] text-[#a8906f]"}`}>
              {v.shared.length ? `성격 ${v.shared.length}개 통함 · 💎 +${v.shared.length}` : "통하는 성격 없음"}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

function Menu({ onDone }: { onDone: () => void }) {
  const reset = useLivly((s) => s.reset);
  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={() => {
          if (confirm("두 리블리를 7일차 시드 데이터로 되돌릴까요? 직접 키운 기록은 사라져요.")) {
            reset();
            onDone();
          }
        }}
        className="rounded-xl bg-[#f8f1e4] px-4 py-3 text-left text-sm text-[#6b5640]"
      >
        ↺ 데모 초기화 <span className="text-xs text-[#a8906f]">— 모모·콩이 7일차 시드로 되돌리기</span>
      </button>
      <p className="px-1 text-[11px] leading-5 text-[#a8906f]">
        리블리 AI 관찰일지 · 해커톤 데모. 캐릭터와 배경은 자체 일러스트예요.
      </p>
    </div>
  );
}

function CompareView({ livlys }: { livlys: Livly[] }) {
  const maxShared = Math.min(...livlys.map((l) => l.diaries.length));
  const [day, setDay] = useState(Math.min(5, maxShared));

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs leading-5 text-[#8a7559]">
        같은 섬 날씨, 돌본 방식만 달랐던 두 리블리. 모모는 매일 쓰다듬어 줬고, 콩이는 먹이만 주고 자주 비웠어요.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {livlys.map((l) => {
          const t = computeTraits(l.baseTraits, l.logs, l.day);
          const done = l.logs.filter((x) => x.day < l.day);
          const absent = Array.from({ length: l.day - 1 }, (_, i) => i + 1).filter((d) => !l.logs.some((x) => x.day === d)).length;
          const count = (a: ActionKey) => done.filter((x) => x.action === a).length;
          const top = topTraits(t);
          return (
            <div key={l.id} className="rounded-2xl border border-[#efe5d4] bg-white p-2">
              <div className="flex items-center gap-2">
                <div className="thumb flex h-12 w-12 items-end justify-center overflow-hidden rounded-lg">
                  <LivlyCharacter artId={l.id} color={l.color} accent={l.accent} mood={top[0] === "lazy" ? "나른함" : "행복"} size={46} bob={false} />
                </div>
                <div>
                  <p className="font-game text-sm text-[#4a3826]">{l.name}</p>
                  <p className="text-[10px] text-[#a8906f]">
                    #{TRAIT_LABEL[top[0]]} #{TRAIT_LABEL[top[1]]}
                  </p>
                </div>
              </div>
              <TraitRadar traits={t} color={l.accent} height={170} compact />
              <div className="flex flex-wrap gap-1 text-[10px] text-[#6b5640]">
                {ACTION_KEYS.map((a) => (
                  <span key={a} className="rounded-full bg-[#f6eee0] px-1.5 py-0.5">
                    {ACTIONS[a].emoji}
                    {count(a)}
                  </span>
                ))}
                <span className="rounded-full bg-[#fde7df] px-1.5 py-0.5 text-[#a0502e]">미접속 {absent}일</span>
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <p className="font-game mb-2 text-sm text-[#a87a35]">같은 날 일지 나란히 보기</p>
        <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
          {Array.from({ length: maxShared }, (_, i) => i + 1).map((d) => (
            <button
              key={d}
              onClick={() => setDay(d)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs transition ${
                d === day ? "bg-[#e0a24a] text-white" : "bg-[#f6eee0] text-[#6b5640]"
              }`}
            >
              {d}일차 {WEATHER_EMOJI[weatherForDay(d)] ?? ""}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {livlys.map((l) => {
            const d = l.diaries.find((x) => x.day === day);
            return d ? <DiaryCard key={l.id} diary={d} livly={l} compact /> : null;
          })}
        </div>
      </div>
    </div>
  );
}
