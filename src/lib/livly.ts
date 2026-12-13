// 리블리 돌봄 → 성격 규칙. 서버(API 라우트)와 브라우저 양쪽에서 쓴다.

export const TRAIT_KEYS = ["affection", "appetite", "playful", "curious", "lazy", "tidy"] as const;
export type TraitKey = (typeof TRAIT_KEYS)[number];
export type Traits = Record<TraitKey, number>;

export const TRAIT_LABEL: Record<TraitKey, string> = {
  affection: "다정함",
  appetite: "먹보",
  playful: "장난기",
  curious: "호기심",
  lazy: "느긋함",
  tidy: "깔끔함",
};

/** 일지에 드러나는 모습 (프롬프트와 로컬 일지에서 사용) */
export const TRAIT_BEHAVIOR: Record<TraitKey, string> = {
  affection: "주인 곁을 졸졸 따라다님. 먹거나 씻는 중에도 주인 쪽을 먼저 보고, 손길이 멈추면 머리로 손을 밀어 올림",
  appetite: "먹이 시간을 기다리며 서성임. 빨리 먹고, 다 먹은 뒤 주인 손이나 빈자리를 킁킁거림. 다른 돌봄 중에도 먹을 것 쪽으로 고개가 돌아감",
  playful: "장난을 먼저 걸어 옴. 샤워 물방울이나 쓰다듬는 손도 놀이로 바꿈",
  curious: "새 물건·소리·냄새 앞에서 멈춰 고개를 갸웃하고 코로 확인함",
  lazy: "서두르지 않음. 천천히 먹고, 돌봄 중에도 졸거나 드러눕고, 자리를 잘 옮기지 않음. 방치되면 조금 삐침",
  tidy: "털을 자주 고름. 먹은 뒤 입가를 닦고, 샤워를 반기며, 몸이 더러워지면 질색함",
};

export const ACTION_KEYS = ["feed", "shower", "poop", "pet", "play", "decorate", "nap", "park"] as const;
export type ActionKey = (typeof ACTION_KEYS)[number];

export type ActionDef = {
  label: string;
  emoji: string;
  /** 누를 때마다 오르는 성격 (없으면 상태치만 바뀜) */
  trait?: TraitKey;
  logText: string;
  exp: number;
  satiety: number;
  smell: number;
};

export const ACTIONS: Record<ActionKey, ActionDef> = {
  feed: { label: "먹이", emoji: "🐞", trait: "appetite", logText: "주인이 먹이(무당벌레)를 줌", exp: 10, satiety: 30, smell: 2 },
  shower: { label: "샤워", emoji: "🚿", trait: "tidy", logText: "주인이 샤워를 시켜 줌", exp: 8, satiety: 0, smell: -50 },
  poop: { label: "똥", emoji: "💎", logText: "똥으로 보석을 쌈 (주인이 주워 감)", exp: 6, satiety: -15, smell: 10 },
  pet: { label: "쓰다듬기", emoji: "🤲", trait: "affection", logText: "주인이 쓰다듬어 줌", exp: 4, satiety: 0, smell: 0 },
  play: { label: "놀아주기", emoji: "🧶", trait: "playful", logText: "주인과 공놀이를 함", exp: 6, satiety: -5, smell: 5 },
  decorate: { label: "섬 꾸미기", emoji: "🌷", trait: "curious", logText: "섬에 새 아이템이 놓임", exp: 4, satiety: 0, smell: 0 },
  nap: { label: "재우기", emoji: "🌙", trait: "lazy", logText: "주인이 자장가를 불러 재워 줌", exp: 4, satiety: -5, smell: 0 },
  park: { label: "공원", emoji: "🌳", trait: "curious", logText: "공원에 가서 다른 리블리를 만남", exp: 6, satiety: -5, smell: 5 },
};

export const MOODS = ["신남", "행복", "평온", "나른함", "궁금", "배고픔", "시무룩", "삐침"] as const;
export type Mood = (typeof MOODS)[number];

export const MOOD_EMOJI: Record<Mood, string> = {
  신남: "✨",
  행복: "🌸",
  평온: "🍃",
  나른함: "💤",
  궁금: "❓",
  배고픔: "🍙",
  시무룩: "🌧️",
  삐침: "💢",
};

/** 기분을 높낮이(1 낮음 ~ 5 높음)로 옮긴 값. 성격 리포트의 일차별 기분 그래프에 쓴다. */
export const MOOD_LEVEL: Record<Mood, number> = {
  신남: 5,
  행복: 4,
  평온: 3,
  궁금: 3,
  나른함: 2,
  배고픔: 2,
  시무룩: 1,
  삐침: 1,
};

/** 공원에서 만난 리블리. shared는 두 리블리의 상위 성격 2개 중 겹치는 것. */
export type ParkMeet = { id: string; name: string; color: string; accent: string; top: TraitKey[]; shared: TraitKey[] };

export type CareLog = { day: number; action: ActionKey; at: number; /** 공원에 간 로그에만 있음 */ meet?: ParkMeet };

/** 공원에 놀러 오는 손님 리블리 (성격이 정해져 있다) */
export const PARK_GUESTS: Omit<ParkMeet, "shared">[] = [
  { id: "dubu", name: "두부", color: "#fff1d6", accent: "#f2b866", top: ["affection", "appetite"] },
  { id: "bori", name: "보리", color: "#ffe0b8", accent: "#f08a5d", top: ["playful", "curious"] },
  { id: "haneul", name: "하늘", color: "#cfe3ff", accent: "#6fa2e8", top: ["lazy", "tidy"] },
];

/** 성격이 통하는 정도: 상위 성격 2개 중 겹치는 것 */
export function sharedTraits(mine: TraitKey[], theirs: TraitKey[]): TraitKey[] {
  return mine.filter((t) => theirs.includes(t));
}

/** 그날 공원에서 만난 리블리 (안 갔으면 null) */
export function parkMeetOf(logs: CareLog[], day: number): ParkMeet | null {
  return logs.find((l) => l.day === day && l.action === "park")?.meet ?? null;
}

/** 공원에서 성격이 통한 만큼 그날 /똥의 보석이 늘어난다 (겹치는 성격 1개당 +1) */
export function parkGemBonus(logs: CareLog[], day: number): number {
  return parkMeetOf(logs, day)?.shared.length ?? 0;
}

/** 그림일기의 중심 장면: 그날 한 돌봄 중 하나, 또는 혼자 보낸 날 */
export type DiaryScene = ActionKey | "alone";
export const isDiaryScene = (x: unknown): x is DiaryScene =>
  x === "alone" || (ACTION_KEYS as readonly unknown[]).includes(x);

export type Diary = {
  day: number;
  weather: string;
  title: string;
  body: string;
  inner: string;
  mood: Mood;
  topTraits: TraitKey[];
  source: "seed" | "ai" | "local";
  /** 카드 그림 칸에 그릴 장면 (없으면 리블리만 그린다) */
  scene?: DiaryScene;
  /** 그 장면의 돌봄을 그날 몇 번 했는지 (먹이 마릿수 그림에 쓴다) */
  sceneCount?: number;
  /** 그날 공원에서 만난 리블리 (그림에 함께 그린다). shared는 통한 성격 수 */
  friend?: { name: string; color: string; accent: string; shared: number };
};

export type Livly = {
  id: string;
  name: string;
  color: string; // 몸 색
  accent: string; // 귀·볼 색
  day: number; // 진행 중인 날
  baseTraits: Traits;
  logs: CareLog[];
  diaries: Diary[];
};

// ── 규칙 ──────────────────────────────────────────────
export const PER_ACTION = 3;
export const ABSENT_LAZY = 5;
export const ABSENT_AFFECTION = -2;
export const EXP_PER_LEVEL = 100;
export const START_SATIETY = 60;
export const START_SMELL = 10;
/** 하루가 지나면 배가 꺼지고 냄새가 쌓인다 */
export const DAILY_HUNGER = -20;
export const DAILY_SMELL = 15;

const clamp = (n: number) => Math.max(0, Math.min(100, n));

export type Status = {
  traits: Traits;
  satiety: number;
  smell: number;
  exp: number;
  level: number;
  /** 현재 레벨 안에서의 경험치 % */
  expPct: number;
};

/** 하루를 마칠 때의 상태가 성격에 남기는 흔적. 일지 프롬프트에도 쓴다. */
export function endOfDayNotes(satiety: number, smell: number, absent: boolean): { note: string; delta: Partial<Traits> }[] {
  const out: { note: string; delta: Partial<Traits> }[] = [];
  if (absent) out.push({ note: "주인이 오지 않음", delta: { lazy: ABSENT_LAZY, affection: ABSENT_AFFECTION } });
  if (satiety <= 20) out.push({ note: `배가 고픈 채로 하루를 마침 (포만도 ${satiety}%)`, delta: { appetite: 3, affection: -1 } });
  else if (satiety >= 85) out.push({ note: `배가 불러 늘어진 채로 하루를 마침 (포만도 ${satiety}%)`, delta: { lazy: 2 } });
  if (smell >= 60) out.push({ note: `몸에서 냄새가 많이 남 (냄새 ${smell}%)`, delta: { tidy: -3, lazy: 1 } });
  else if (smell <= 15) out.push({ note: `털이 보송보송하게 깨끗함 (냄새 ${smell}%)`, delta: { tidy: 2 } });
  return out;
}

/**
 * 로그로 상태(성격·포만도·냄새·경험치)를 처음부터 다시 계산한다.
 * - 1 ~ (day-1)일: 끝난 날. 그날 마지막 상태로 성격 흔적을 남기고, 다음 날로 넘어가며 배가 꺼지고 냄새가 쌓인다.
 * - day일(진행 중): 지금까지 누른 돌봄만 반영한다.
 */
export function computeStatus(base: Traits, logs: CareLog[], day: number): Status {
  const t: Traits = { ...base };
  let satiety = START_SATIETY;
  let smell = START_SMELL;
  let exp = 0;
  for (let d = 1; d <= day; d++) {
    const dayLogs = logs.filter((l) => l.day === d);
    for (const l of dayLogs) {
      const a = ACTIONS[l.action];
      if (a.trait) t[a.trait] = clamp(t[a.trait] + PER_ACTION);
      satiety = clamp(satiety + a.satiety);
      smell = clamp(smell + a.smell);
      exp += a.exp;
    }
    if (d < day) {
      for (const { delta } of endOfDayNotes(satiety, smell, dayLogs.length === 0)) {
        for (const [k, v] of Object.entries(delta) as [TraitKey, number][]) t[k] = clamp(t[k] + v);
      }
      satiety = clamp(satiety + DAILY_HUNGER);
      smell = clamp(smell + DAILY_SMELL);
    }
  }
  return {
    traits: t,
    satiety,
    smell,
    exp,
    level: Math.floor(exp / EXP_PER_LEVEL) + 1,
    expPct: exp % EXP_PER_LEVEL,
  };
}

export function computeTraits(base: Traits, logs: CareLog[], day: number): Traits {
  return computeStatus(base, logs, day).traits;
}

/** 지금 이 돌봄을 할 수 있는지 (안 되면 이유) */
export type MoodPoint = {
  day: number;
  mood: Mood;
  level: number;
  /** 돌봄이 하나도 없던 날 */
  absent: boolean;
  /** 그날 하루 동안 가장 많이 오른 성격 (오른 게 없으면 null) */
  rise: { trait: TraitKey; delta: number } | null;
};

/** 일지에 적힌 기분과, 그날 하루가 성격에 남긴 변화를 일차별로 묶는다. */
export function moodHistory(livly: Pick<Livly, "baseTraits" | "logs" | "diaries">): MoodPoint[] {
  // d일을 마친 뒤의 성격 (그날 돌봄 + 하루 마감 때의 상태 반영)
  const traitsAfter = (d: number) =>
    d < 1 ? livly.baseTraits : computeTraits(livly.baseTraits, livly.logs.filter((l) => l.day <= d), d + 1);
  return [...livly.diaries]
    .sort((x, y) => x.day - y.day)
    .map((diary) => {
      const before = traitsAfter(diary.day - 1);
      const after = traitsAfter(diary.day);
      let rise: MoodPoint["rise"] = null;
      for (const k of TRAIT_KEYS) {
        const delta = after[k] - before[k];
        if (delta > 0 && (!rise || delta > rise.delta)) rise = { trait: k, delta };
      }
      return {
        day: diary.day,
        mood: diary.mood,
        level: MOOD_LEVEL[diary.mood] ?? 3,
        absent: !livly.logs.some((l) => l.day === diary.day),
        rise,
      };
    });
}

export function careBlock(action: ActionKey, s: Pick<Status, "satiety" | "smell">): string | null {
  if (action === "feed" && s.satiety >= 100) return "배가 불러서 더는 못 먹어요";
  if (action === "poop" && s.satiety < 20) return "지금은 나올 게 없어요… 먹이를 먼저 주세요";
  if (action === "shower" && s.smell <= 0) return "이미 보송보송해요";
  return null;
}

export function topTraits(t: Traits, n = 2): TraitKey[] {
  return [...TRAIT_KEYS].sort((a, b) => t[b] - t[a]).slice(0, n);
}

export function countActions(logs: CareLog[]): Partial<Record<ActionKey, number>> {
  const c: Partial<Record<ActionKey, number>> = {};
  for (const l of logs) c[l.action] = (c[l.action] ?? 0) + 1;
  return c;
}

/** 두 리블리가 같은 날씨를 겪도록 날짜로 정해지는 날씨 */
const WEATHER = ["맑음", "구름 조금", "맑음", "바람 부는 날", "비", "맑음", "흐림", "보슬비", "맑음", "눈"];
export function weatherForDay(day: number): string {
  return WEATHER[(day - 1) % WEATHER.length];
}

/** 성격별 말풍선 대사 (보조 기능) */
export const BUBBLE: Record<TraitKey, string[]> = {
  affection: ["오늘도 옆에 있어 줄 거지?", "손 냄새 좋아…", "어디 가? 나도 갈래!"],
  appetite: ["혹시… 간식 시간이야?", "냠냠 소리가 들린 것 같은데!", "배꼽시계가 울려요"],
  playful: ["잡아 봐라~!", "공 어디 숨겼어?", "심심해! 놀자 놀자"],
  curious: ["저건 뭐지? 처음 보는 건데!", "냄새 맡아 봐도 돼?", "섬에 뭔가 달라졌어"],
  lazy: ["조금만 더 잘래…", "햇볕 따뜻하다…", "흥, 이제 왔어?"],
  tidy: ["털 고르는 중이야, 잠깐만!", "흙 묻은 손으로 만지면 안 돼~", "보송보송한 기분 최고"],
};

export function yesterdaySummary(diaries: Diary[]): string | null {
  const last = diaries[diaries.length - 1];
  if (!last) return null;
  const first = last.body.split(/(?<=[.!?…])\s/)[0];
  return `${last.day}일차 「${last.title}」 — ${first}`;
}

export type DiaryRequest = {
  name: string;
  day: number;
  weather: string;
  topTraits: string[];
  traits: Record<string, number>;
  actions: Partial<Record<ActionKey, number>>;
  absent: boolean;
  yesterday: string | null;
  /** 하루를 마칠 때의 상태 (포만도·냄새 등) */
  notes: string[];
  /** 그날 공원에서 만난 리블리 (성격 키) */
  park?: { name: string; top: string[]; shared: string[] } | null;
};

