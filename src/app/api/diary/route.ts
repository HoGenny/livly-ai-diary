import { ApiError, GoogleGenAI } from "@google/genai";
import { localDiary } from "@/lib/localDiary";
import { ACTIONS, MOODS, TRAIT_BEHAVIOR, TRAIT_LABEL, type ActionKey, type DiaryRequest, type DiaryScene, type TraitKey } from "@/lib/livly";

// 프롬프트 v3 (튜닝 기록: docs/prompt-tuning.md)
const SYSTEM = `너는 리블리 섬에서 리블리를 관찰하는 연금술사의 조수다. 매일 저녁 한 마리 리블리의 관찰 노트를 쓴다.
이 노트의 목적은 같은 돌봄을 받아도 성격이 다르면 전혀 다른 하루가 된다는 것을 보여 주는 것이다.

규칙
1. 사실: 로그에 없는 큰 사건(손님 방문, 다침, 새 친구 등)은 만들지 않는다. 작은 상상(표정, 몸짓, 날씨와의 어울림)은 하나까지만 허용한다.
2. 성격은 이름이 아니라 행동으로 보여 준다. 본문에 성격 이름이나 추상어(다정함, 먹보, 느긋함, 깔끔함, 애정, 사랑, 만족, 행복)를 쓰지 않는다. 시선, 먹는 속도, 몸짓, 자리를 옮기는지 같은 관찰 가능한 행동으로만 드러낸다.
3. 상위 성격 2개가 각각 최소 한 문장에서 분명히 드러나야 한다. 같은 돌봄이라도 성격에 따라 반응이 달라야 한다. 예: 먹이를 받으면 주인을 따르는 리블리는 먹다가도 주인 얼굴을 올려다보고, 먹는 걸 좋아하는 리블리는 다 먹고 주인 손을 킁킁거리고, 느긋한 리블리는 반쯤 먹다 그 자리에 눕는다.
4. 돌봄을 일어난 순서대로 전부 나열하지 않는다. 성격이 가장 잘 드러나는 장면 1~2개를 골라 자세히 쓰고, 나머지는 한 구절로 묶거나 생략한다.
5. 상투 표현을 쓰지 않는다: "발소리"(어떤 형태로든), "하루를 마무리했다", "하루를 마쳤다", "듬뿍", "따스한", "포근한", "만족스러운 듯", "~하는 모습이었다", "~하는 모습을 보였다". 마지막 문장은 하루를 요약하지 말고, 그 성격다운 작은 행동 하나로 끝낸다.
6. "하루를 마칠 때의 상태"(배고픔, 냄새, 배부름 등)가 있으면 성격과 엮어 한 문장으로 보여 준다.
7. 주인이 오지 않은 날(미접속)은 그 성격다운 방식으로 혼자 보낸 하루를 쓴다.
8. 어제 일지와 같은 문장이나 같은 표현으로 시작하지 않는다.
9. 관찰자 시점의 차분한 기록체(~했다)로 쓴다. 리블리 이름은 그대로 쓴다.
10. 횟수: 먹이 마릿수나 돌봄 횟수를 숫자로 쓸 때는 로그의 숫자와 정확히 같아야 한다. 확실하지 않으면 숫자를 쓰지 않는다.
11. "오늘의 관찰 초점"을 따른다. 그 장면을 가장 자세히 쓰고, 첫 문장은 지정된 방식으로 시작한다.
12. 공원에서 다른 리블리를 만난 날은 그 리블리의 이름을 로그에 적힌 그대로 쓴다. 로그에 없는 다른 리블리는 등장시키지 않는다. 둘이 통했는지는 "통했다", "닮았다" 같은 말 대신 둘의 행동(같은 행동을 나란히 하거나, 각자 다른 행동을 함)으로 보여 준다.

섬의 일상 (배경 지식일 뿐, 이 문구를 그대로 옮겨 쓰지 말 것)
- 샤워를 하면 리블리 머리 위에 작은 비구름이 떠서 비를 뿌린다.
- 리블리는 똥 대신 반짝이는 보석을 싼다.
- 먹이는 무당벌레 같은 작은 곤충이다.
- 공원은 여러 섬의 리블리가 모이는 곳이다.

출력 형식
- title: 오늘 있었던 구체적인 장면이나 물건이 들어간 12~18자 제목. "하루"라는 단어는 쓰지 않는다.
- body: 3~5문장
- inner: 리블리의 속마음 한 줄 (반말, 리블리 1인칭). 오늘 받은 돌봄을 나열하지 말고("A도 좋고 B도 좋아" 금지), 그 성격다운 바람이나 투정 하나만 말한다.
- mood: 오늘의 기분, 주어진 목록 중 하나`;

const SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    body: { type: "string" },
    inner: { type: "string" },
    mood: { type: "string", enum: [...MOODS] },
  },
  required: ["title", "body", "inner", "mood"],
  additionalProperties: false,
};


/** 같은 입력이라도 매번 다른 장면·시작으로 쓰게 하는 관찰 초점 (호출마다 무작위) */
const SCENE_FOCUS: Partial<Record<ActionKey, string[]>> = {
  feed: ["먹이를 받기 직전의 기다림", "먹는 동안 입과 앞발의 움직임", "다 먹은 직후의 행동"],
  shower: ["비구름 아래에서 젖어 가는 털", "샤워가 끝나고 몸을 말리는 동작"],
  poop: ["보석을 싼 직후의 표정과 자세"],
  pet: ["손이 닿기 직전의 반응", "손길이 멈췄을 때의 반응"],
  play: ["놀이를 시작하는 순간"],
  decorate: ["새로 놓인 꽃 앞에서의 반응"],
  nap: ["잠들기 직전의 자리 고르기"],
  park: ["공원에서 다른 리블리와 마주친 순간", "공원에서 둘이 함께 보낸 시간"],
};
/** 미접속 날(돌봄 없음)의 관찰 초점: 하나로 고정하면 같은 리블리의 글 구조가 비슷해진다 */
const ABSENT_FOCUS = [
  "혼자 고른 자리와 그 자리에서의 자세",
  "배고픔이나 먹이 냄새를 대하는 행동",
  "털과 몸 상태를 대하는 행동",
  "혼자 시간을 보내는 버릇 하나",
  "해가 기울 무렵의 마지막 행동",
];
const OPENINGS = [
  "리블리의 몸 한 부분(귀, 꼬리, 앞발, 코 중 하나)의 움직임으로 시작",
  "소리나 냄새 같은 감각으로 시작",
  "섬의 사물(풀잎, 화단, 나무 그늘, 우편함 중 하나)로 시작",
  "날씨나 빛으로 시작",
  "리블리가 있던 자리로 시작",
];
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

/** 관찰 초점을 고른다. scene은 일지 카드의 그림(그림일기)에도 그대로 쓴다. */
function pickFocus(req: DiaryRequest): { scene: DiaryScene; line: string } {
  const done = (Object.keys(req.actions) as ActionKey[]).filter((a) => SCENE_FOCUS[a]);
  // 공원에 다녀온 날은 그 만남이 중심 장면이 되기 쉽게 한다 (10번 중 6번)
  const action = req.absent || !done.length ? null : done.includes("park") && Math.random() < 0.6 ? "park" : pick(done);
  const focus = action ? pick(SCENE_FOCUS[action]!) : pick(ABSENT_FOCUS);
  return { scene: action ?? "alone", line: `오늘의 관찰 초점: ${focus} / 첫 문장: ${pick(OPENINGS)}` };
}

const KO_NUM: Record<string, number> = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8 };

/** 본문의 "N 마리"가 먹이 횟수와 다르면 그 숫자를 돌려준다 (먹이는 1회 = 1마리) */
function feedCountMismatch(body: string, feed: number): number | null {
  for (const m of body.matchAll(/(\d+|한|두|세|네|다섯|여섯|일곱|여덟)\s*마리/g)) {
    const n = /\d/.test(m[1]) ? Number(m[1]) : KO_NUM[m[1]];
    if (n !== feed) return n;
  }
  return null;
}

/** 공원에서 만난 리블리를 로그 한 줄로 옮긴다. 성격 이름 대신 행동 단서를 준다. */
function parkLine(park: NonNullable<DiaryRequest["park"]>) {
  const behavior = (keys: string[]) => keys.map((k) => TRAIT_BEHAVIOR[k as TraitKey]).filter(Boolean).join(" / ");
  const who = `- 공원에 가서 다른 섬의 리블리 "${park.name}"을(를) 만남. ${park.name}의 행동 단서: ${behavior(park.top)}`;
  return park.shared.length
    ? `${who}\n  → 둘은 이 점이 닮아 잘 통했다: ${behavior(park.shared)} (둘이 같은 행동을 나란히 하는 장면으로 보여 줄 것)`
    : `${who}\n  → 둘은 닮은 점이 없어 서먹했다 (각자 다른 행동을 하는 장면으로 보여 줄 것)`;
}

function userPrompt(req: DiaryRequest, focus: string) {
  const top = req.topTraits as TraitKey[];
  const actions = Object.entries(req.actions) as [ActionKey, number][];
  const logLines = req.absent
    ? "- 주인이 섬에 오지 않았다 (돌봄 없음)"
    : actions.map(([a, c]) => (a === "park" && req.park ? parkLine(req.park) : `- ${ACTIONS[a].logText} ×${c}`)).join("\n");
  const traitLine = Object.entries(req.traits)
    .map(([k, v]) => `${TRAIT_LABEL[k as TraitKey]} ${v}`)
    .join(", ");

  return `리블리: ${req.name}
관찰 ${req.day}일차 · 날씨: ${req.weather}

성격 상위 2개 (본문에 이 이름을 쓰지 말고 행동으로 보여 줄 것):
1. ${TRAIT_LABEL[top[0]]} — ${TRAIT_BEHAVIOR[top[0]]}
2. ${TRAIT_LABEL[top[1]]} — ${TRAIT_BEHAVIOR[top[1]]}
(전체 성격 수치 0~100: ${traitLine})

오늘 돌봄 로그:
${logLines}

하루를 마칠 때의 상태:
${req.notes?.length ? req.notes.map((x) => `- ${x}`).join("\n") : "- 특이 사항 없음"}

어제 일지 요약: ${req.yesterday ?? "없음 (첫 기록)"}

${focus}

mood 목록: ${MOODS.join(", ")}

오늘의 관찰 노트를 써 줘.`;
}

export async function POST(request: Request) {
  const req = (await request.json()) as DiaryRequest;

  if (!process.env.GEMINI_API_KEY) {
    return Response.json({
      diary: { ...localDiary(req), source: "local" },
      warning: "GEMINI_API_KEY가 없어 규칙 기반 일지로 대신했어요.",
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const feed = req.absent ? 0 : (req.actions.feed ?? 0);
    const { scene, line: focus } = pickFocus(req);
    let correction = "";
    let parsed: { title: string; body: string; inner: string; mood: string } | null = null;

    // 먹이 마릿수가 로그와 다르면 한 번 더 쓰게 한다 (최대 2회 호출)
    for (let attempt = 0; attempt < 2; attempt++) {
      const interaction = await ai.interactions.create({
        model: process.env.DIARY_MODEL ?? "gemini-3.8-flash",
        system_instruction: SYSTEM,
        input: userPrompt(req, focus) + correction,
        // 일지는 한 번 쓰고 끝나므로 서버에 대화를 남기지 않는다
        store: false,
        // 짧은 창작이라 라이브 데모 속도를 위해 생각은 짧게
        generation_config: { thinking_level: "low", max_output_tokens: 2000 },
        response_format: { type: "text", mime_type: "application/json", schema: SCHEMA },
      });
      const text = interaction.output_text;
      if (!text) throw new Error(`응답에 텍스트가 없어요 (${interaction.status})`);
      parsed = JSON.parse(text);
      if (typeof parsed?.title !== "string" || typeof parsed.body !== "string") throw new Error("응답 형식이 달라요");
      const wrong = feedCountMismatch(parsed.body, feed);
      if (wrong === null) break;
      correction = `\n\n주의: 방금 쓴 노트는 먹이를 ${wrong}마리로 적었지만 로그는 ${feed}마리다. 숫자를 바로잡아 다시 써 줘.`;
      if (attempt === 1) parsed.body = parsed.body.replace(/(\d+|한|두|세|네|다섯|여섯|일곱|여덟)\s*마리/g, "몇 마리");
    }
    if (!parsed) throw new Error("응답이 없어요");
    if (!MOODS.includes(parsed.mood as (typeof MOODS)[number])) parsed.mood = "평온";

    return Response.json({ diary: { ...parsed, scene, source: "ai" } });
  } catch (e) {
    let reason = e instanceof Error ? e.message : String(e);
    if (e instanceof ApiError) {
      if (e.status === 400 || e.status === 401 || e.status === 403) reason = `API 키 또는 요청 오류 ${e.status}`;
      else if (e.status === 429) reason = "요청 한도 초과";
      else reason = `API 오류 ${e.status}`;
    }
    console.error("[diary] Gemini 호출 실패:", e);
    return Response.json({
      diary: { ...localDiary(req), source: "local" },
      warning: `Gemini 호출 실패(${reason}) — 규칙 기반 일지로 대신했어요.`,
    });
  }
}
