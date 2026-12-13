// API 키가 없거나 호출이 실패했을 때 쓰는 규칙 기반 일지. 데모가 멈추지 않게 하는 안전장치다.
import { ACTIONS, TRAIT_LABEL, type ActionKey, type DiaryRequest, type DiaryScene, type Mood, type TraitKey } from "./livly";

const pick = <T,>(arr: T[], seed: number) => arr[Math.abs(seed) % arr.length];

/** 받침 유무로 조사를 고른다: josa("모모", "은", "는") → "는" */
export function josa(word: string, withBatchim: string, without: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return without;
  return code % 28 === 0 ? without : withBatchim;
}

const fill = (tpl: string, n: string) =>
  tpl.replaceAll("{n은}", n + josa(n, "은", "는")).replaceAll("{n이}", n + josa(n, "이", "가")).replaceAll("{n}", n);

const OPENERS: Record<TraitKey, string[]> = {
  affection: ["{n은} 오늘도 주인의 발소리를 가장 먼저 알아챘다.", "아침부터 {n은} 주인이 오는 길목을 지키고 있었다."],
  appetite: ["{n은} 눈을 뜨자마자 먹이 그릇부터 확인했다.", "오늘 {n}의 하루는 배꼽시계 소리로 시작됐다."],
  playful: ["{n은} 오늘 아침부터 무언가를 굴리며 혼자 신이 나 있었다.", "주인이 오자 {n이} 먼저 장난을 걸어 왔다."],
  curious: ["{n은} 섬 구석구석을 킁킁거리며 달라진 점을 찾았다.", "오늘 {n}의 코끝은 쉴 틈이 없었다."],
  lazy: ["{n은} 해가 한참 높아질 때까지 꼼짝하지 않았다.", "{n은} 오늘도 가장 볕 좋은 자리를 먼저 차지했다."],
  tidy: ["{n은} 아침부터 앞발로 귀를 쓸어내리며 털을 골랐다.", "오늘도 {n은} 풀잎 이슬로 얼굴부터 닦았다."],
};

const ACTION_LINE: Record<ActionKey, Record<TraitKey, string>> = {
  shower: {
    affection: "샤워 구름 아래에서도 주인 쪽을 보며 꼬리를 흔들었다.",
    appetite: "빗방울을 받아먹으려는 듯 입을 벌리고 하늘을 올려다봤다.",
    playful: "샤워 구름 아래에서 빙글빙글 돌며 물방울을 튀겼다.",
    curious: "머리 위에 뜬 작은 구름을 신기하다는 듯 한참 올려다봤다.",
    lazy: "따뜻한 빗줄기를 맞으며 그대로 꾸벅꾸벅 졸았다.",
    tidy: "샤워가 끝나자 몸을 부르르 털고 보송해진 털을 뿌듯하게 살폈다.",
  },
  poop: {
    affection: "볼일을 본 뒤 칭찬해 달라는 듯 주인을 올려다봤다.",
    appetite: "볼일을 보자마자 배가 비었다며 먹이 쪽을 기웃거렸다.",
    playful: "반짝이는 보석을 싸고는 그 주위를 깡충깡충 뛰었다.",
    curious: "방금 싼 보석을 코끝으로 이리저리 굴려 보았다.",
    lazy: "볼일을 마치고 개운한 얼굴로 그 자리에 드러누웠다.",
    tidy: "볼일을 보고는 주인이 치울 때까지 멀찍이 떨어져 기다렸다.",
  },
  pet: {
    affection: "쓰다듬어 주자 손 밑으로 머리를 쏙 밀어 넣고 떨어지지 않았다.",
    appetite: "쓰다듬어 주는 동안에도 시선은 간식 주머니에 가 있었다.",
    playful: "쓰다듬는 손을 앞발로 톡톡 치며 장난으로 받아쳤다.",
    curious: "쓰다듬는 손의 냄새를 한참 맡으며 오늘은 어디를 다녀왔는지 살폈다.",
    lazy: "쓰다듬어 주자 그대로 눈을 감고 반쯤 잠이 들었다.",
    tidy: "쓰다듬기 전에 손에 흙이 묻지 않았는지 냄새부터 확인했다.",
  },
  feed: {
    affection: "먹이를 받으면서도 주인 얼굴을 몇 번이나 올려다봤다.",
    appetite: "먹이를 순식간에 비우고 빈 그릇을 코로 밀어 보였다.",
    playful: "먹이를 한 알씩 굴려 가며 놀이처럼 먹었다.",
    curious: "처음 보는 먹이인 양 이리저리 냄새를 맡은 뒤에야 먹기 시작했다.",
    lazy: "먹이를 먹고 나서 그 자리에 그대로 드러누웠다.",
    tidy: "먹이를 먹고 나서 입가를 앞발로 꼼꼼히 닦았다.",
  },
  play: {
    affection: "공보다 주인의 발뒤꿈치를 쫓는 데 더 열심이었다.",
    appetite: "공놀이를 하다가도 간식 냄새가 나는 쪽으로 자꾸 방향을 틀었다.",
    playful: "공을 물고 도망치며 주인이 쫓아오기를 기다렸다.",
    curious: "굴러간 공보다 공이 멈춘 자리의 풀숲을 더 궁금해했다.",
    lazy: "공을 두어 번 굴리더니 공을 베개 삼아 누워 버렸다.",
    tidy: "공놀이 중에도 털에 풀씨가 붙을 때마다 멈춰서 떼어 냈다.",
  },
  decorate: {
    affection: "새로 놓인 물건을 주인과 함께 보러 가자며 소매를 끌었다.",
    appetite: "새 물건 위에 먹을 것이 없는지 먼저 확인했다.",
    playful: "새 물건 뒤에 숨었다가 튀어나오는 놀이를 발견했다.",
    curious: "새 물건 주변을 세 바퀴나 돌며 꼼꼼히 탐색했다.",
    lazy: "새 물건 그늘이 낮잠 자기 좋다는 것을 금방 알아냈다.",
    tidy: "새 물건 주변의 흙먼지부터 꼬리로 쓸어 냈다.",
  },
  park: {
    affection: "공원에서 새 친구와 놀다가도 몇 번이나 주인 쪽을 돌아봤다.",
    appetite: "공원에서 만난 친구의 입가에서 나는 냄새부터 킁킁거렸다.",
    playful: "공원에서 만난 친구에게 먼저 달려가 꼬리잡기를 걸었다.",
    curious: "공원에서 만난 친구의 주위를 빙 돌며 냄새를 꼼꼼히 확인했다.",
    lazy: "공원에 가서도 친구 옆 그늘에 자리를 잡고 드러누웠다.",
    tidy: "공원 흙길을 걷고 나서 발바닥부터 꼼꼼히 털었다.",
  },
  nap: {
    affection: "자장가를 듣다가 주인 소매 끝을 붙잡은 채 잠들었다.",
    appetite: "잠든 채로도 입을 오물거리는 걸 보니 꿈에서도 무언가를 먹는 모양이다.",
    playful: "잠들기 직전까지 꼬리를 흔들며 장난을 쳤다.",
    curious: "눈이 감기는 와중에도 귀만은 바깥 소리를 쫓고 있었다.",
    lazy: "자장가가 끝나기도 전에 깊은 잠에 빠졌다.",
    tidy: "잠들기 전 털을 한 번 더 정리하고 나서야 눈을 감았다.",
  },
};

const ABSENT_LINE: Record<TraitKey, string> = {
  affection: "주인이 오지 않은 길목을 몇 번이나 돌아보다가 조금 시무룩해졌다.",
  appetite: "빈 그릇 옆을 서성이다가 지난번 간식 받던 자리를 바라봤다.",
  playful: "혼자 공을 굴려 봤지만 받아 줄 사람이 없어 금방 그만두었다.",
  curious: "혼자 섬을 한 바퀴 돌며 어제와 다른 점을 찾아다녔다.",
  lazy: "아무도 오지 않자 오히려 잘됐다는 듯 긴 낮잠을 잤다.",
  tidy: "아무도 씻겨 주지 않아 혼자 털을 고르며 하루를 보냈다.",
};

const INNER: Record<TraitKey, string[]> = {
  affection: ["내일도 옆에 있어 줄 거지?", "손 냄새가 아직 남아 있어."],
  appetite: ["내일 아침 메뉴는 뭘까…", "한 그릇만 더 있었으면."],
  playful: ["내일은 내가 술래 할래!", "다음엔 더 멀리 던져 줘."],
  curious: ["내일은 또 뭐가 생길까?", "저 너머엔 뭐가 있을까."],
  lazy: ["조금만 더 잘래…", "흥, 오늘은 봐줄게."],
  tidy: ["내일도 보송보송하게 해 줘.", "털에 붙은 풀씨, 하나 남았어."],
};

export function localDiary(req: DiaryRequest): { title: string; body: string; inner: string; mood: Mood; scene: DiaryScene } {
  const [t1, t2] = req.topTraits as TraitKey[];
  const n = req.name;
  const seed = req.day * 7 + n.length;
  const lines: string[] = [];

  // 미접속 날에는 주인이 등장하는 도입부를 쓰지 않는다
  if (!req.absent) lines.push(fill(pick(OPENERS[t1], seed), n));
  if (req.weather.includes("비")) lines.push("창밖으로 빗소리가 이어지는 하루였다.");

  let mood: Mood;
  if (req.absent) {
    lines.push(`오늘은 주인이 섬에 오지 않았다. ${fill("{n은}", n)} ${ABSENT_LINE[t1]}`);
    lines.push(ABSENT_LINE[t2 ?? "lazy"]);
    mood = t1 === "lazy" ? "나른함" : t1 === "affection" ? "시무룩" : "삐침";
  } else {
    const done = (Object.entries(req.actions) as [ActionKey, number][]).sort((a, b) => b[1] - a[1]);
    const total = done.reduce((s, [, c]) => s + c, 0);
    lines.push(`오늘 주인은 ${done.map(([a, c]) => `${ACTIONS[a].label} ${c}번`).join(", ")}, 모두 ${total}번 곁에 머물렀다.`);
    for (const [action] of done.slice(0, 2)) lines.push(ACTION_LINE[action][t1]);
    const a = TRAIT_LABEL[t1];
    const b = TRAIT_LABEL[t2];
    lines.push(`조수의 소견: ${a}${josa(a, "과", "와")} ${b}${josa(b, "이", "가")} 오늘 ${n}의 하루를 이끌었다.`);
    const moodBy: Record<TraitKey, Mood> = { affection: "행복", appetite: "배고픔", playful: "신남", curious: "궁금", lazy: "나른함", tidy: "평온" };
    mood = moodBy[t1];
  }

  // 하루를 마칠 때의 포만도·냄새가 남긴 모습 (한 문장)
  const hungry = req.notes?.some((x) => x.startsWith("배가 고픈"));
  const full = req.notes?.some((x) => x.startsWith("배가 불러"));
  const smelly = req.notes?.some((x) => x.startsWith("몸에서 냄새"));
  if (hungry) lines.push("해 질 녘에는 배가 고픈지 빈 그릇 앞에서 작게 투덜거렸다.");
  else if (full) lines.push("배가 너무 불러 저녁 내내 동그랗게 몸을 말고 뒹굴었다.");
  if (smelly) lines.push("털에서 꿉꿉한 냄새가 나는데도 본인은 별로 신경 쓰지 않는 눈치였다.");

  const titleBy: Record<TraitKey, string> = {
    affection: "곁을 지킨 하루",
    appetite: "그릇 앞의 하루",
    playful: "장난이 끊이지 않던 하루",
    curious: "코끝이 바빴던 하루",
    lazy: "느릿느릿 흘러간 하루",
    tidy: "보송보송한 하루",
  };

  // 그림 칸의 장면: 가장 많이 한 돌봄 (본문에서 가장 먼저 묘사하는 돌봄과 같다)
  const mostDone = (Object.entries(req.actions) as [ActionKey, number][]).sort((a, b) => b[1] - a[1])[0]?.[0];
  const scene: DiaryScene = req.absent || !mostDone ? "alone" : mostDone;

  return {
    scene,
    title: `${req.weather}, ${req.absent ? "혼자 보낸 하루" : titleBy[t1]}`,
    body: lines.slice(0, 7).join(" "),
    inner: pick(INNER[t1], seed),
    mood,
  };
}
