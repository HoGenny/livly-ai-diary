import { ApiError, GoogleGenAI } from "@google/genai";
import { localDiary } from "@/lib/localDiary";
import { ACTIONS, MOODS, TRAIT_BEHAVIOR, TRAIT_LABEL, type ActionKey, type DiaryRequest, type TraitKey } from "@/lib/livly";

// 프롬프트 v2 (튜닝 기록: docs/prompt-tuning.md)
const SYSTEM = `너는 리블리 섬에서 리블리를 관찰하는 연금술사의 조수다. 매일 저녁 한 마리 리블리의 관찰 노트를 쓴다.
이 노트의 목적은 같은 돌봄을 받아도 성격이 다르면 전혀 다른 하루가 된다는 것을 보여 주는 것이다.

규칙
1. 사실: 로그에 없는 큰 사건(손님 방문, 다침, 새 친구 등)은 만들지 않는다. 작은 상상(표정, 몸짓, 날씨와의 어울림)은 하나까지만 허용한다.
2. 성격은 이름이 아니라 행동으로 보여 준다. 본문에 성격 이름이나 추상어(다정함, 먹보, 느긋함, 깔끔함, 애정, 사랑, 만족, 행복)를 쓰지 않는다. 시선, 먹는 속도, 몸짓, 자리를 옮기는지 같은 관찰 가능한 행동으로만 드러낸다.
3. 상위 성격 2개가 각각 최소 한 문장에서 분명히 드러나야 한다. 같은 돌봄이라도 성격에 따라 반응이 달라야 한다. 예: 먹이를 받으면 주인을 따르는 리블리는 먹다가도 주인 얼굴을 올려다보고, 먹는 걸 좋아하는 리블리는 다 먹고 주인 손을 킁킁거리고, 느긋한 리블리는 반쯤 먹다 그 자리에 눕는다.
4. 돌봄을 일어난 순서대로 전부 나열하지 않는다. 성격이 가장 잘 드러나는 장면 1~2개를 골라 자세히 쓰고, 나머지는 한 구절로 묶거나 생략한다.
5. 상투 표현을 쓰지 않는다: "발소리를 알아채고", "하루를 마무리했다", "하루를 마쳤다", "듬뿍", "따스한", "포근한", "만족스러운 듯", "~하는 모습이었다", "~하는 모습을 보였다". 마지막 문장은 하루를 요약하지 말고, 그 성격다운 작은 행동 하나로 끝낸다.
6. "하루를 마칠 때의 상태"(배고픔, 냄새, 배부름 등)가 있으면 성격과 엮어 한 문장으로 보여 준다.
7. 주인이 오지 않은 날(미접속)은 그 성격다운 방식으로 혼자 보낸 하루를 쓴다.
8. 어제 일지와 같은 문장이나 같은 표현으로 시작하지 않는다.
9. 관찰자 시점의 차분한 기록체(~했다)로 쓴다. 리블리 이름은 그대로 쓴다.

섬의 일상 (배경 지식일 뿐, 이 문구를 그대로 옮겨 쓰지 말 것)
- 샤워를 하면 리블리 머리 위에 작은 비구름이 떠서 비를 뿌린다.
- 리블리는 똥 대신 반짝이는 보석을 싼다.
- 먹이는 무당벌레 같은 작은 곤충이다.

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

function userPrompt(req: DiaryRequest) {
  const top = req.topTraits as TraitKey[];
  const actions = Object.entries(req.actions) as [ActionKey, number][];
  const logLines = req.absent
    ? "- 주인이 섬에 오지 않았다 (돌봄 없음)"
    : actions.map(([a, c]) => `- ${ACTIONS[a].logText} ×${c}`).join("\n");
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
    const interaction = await ai.interactions.create({
      model: process.env.DIARY_MODEL ?? "gemini-3.8-flash",
      system_instruction: SYSTEM,
      input: userPrompt(req),
      // 일지는 한 번 쓰고 끝나므로 서버에 대화를 남기지 않는다
      store: false,
      // 짧은 창작이라 라이브 데모 속도를 위해 생각은 짧게
      generation_config: { thinking_level: "low", max_output_tokens: 2000 },
      response_format: { type: "text", mime_type: "application/json", schema: SCHEMA },
    });

    const text = interaction.output_text;
    if (!text) throw new Error(`응답에 텍스트가 없어요 (${interaction.status})`);
    const parsed = JSON.parse(text);
    if (typeof parsed.title !== "string" || typeof parsed.body !== "string") throw new Error("응답 형식이 달라요");
    if (!MOODS.includes(parsed.mood)) parsed.mood = "평온";

    return Response.json({ diary: { ...parsed, source: "ai" } });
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
