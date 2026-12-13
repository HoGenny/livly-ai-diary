// 데모용 7일치 시드 데이터: 성격이 다른 리블리 2마리.
// 일지는 미리 써 둔 캐시라서, 발표 중 API가 실패해도 비교 화면은 그대로 동작한다.
import { computeTraits, topTraits, weatherForDay, type ActionKey, type CareLog, type Diary, type DiaryScene, type Livly, type Mood, type Traits } from "./livly";

/** scene: 일지 카드의 그림 칸에 그릴 장면 (본문의 중심 장면과 맞춘다) */
type DayPlan = { actions: ActionKey[]; scene: DiaryScene; title: string; body: string; inner: string; mood: Mood };

function build(
  id: string,
  name: string,
  color: string,
  accent: string,
  baseTraits: Traits,
  plan: DayPlan[],
): Livly {
  const logs: CareLog[] = plan.flatMap((p, i) => p.actions.map((action, j) => ({ day: i + 1, action, at: j })));
  const diaries: Diary[] = plan.map((p, i) => {
    const day = i + 1;
    return {
      day,
      weather: weatherForDay(day),
      title: p.title,
      body: p.body,
      inner: p.inner,
      mood: p.mood,
      topTraits: topTraits(computeTraits(baseTraits, logs, day + 1)),
      source: "seed",
      scene: p.scene,
      sceneCount: p.scene === "alone" ? undefined : p.actions.filter((x) => x === p.scene).length,
    };
  });
  return { id, name, color, accent, day: plan.length + 1, baseTraits, logs, diaries };
}

// A: 매일 쓰다듬어 준 리블리
const momo = build(
  "momo",
  "모모",
  "#ffc9d6",
  "#ff8fab",
  { affection: 35, appetite: 30, playful: 30, curious: 30, lazy: 25, tidy: 30 },
  [
    {
      actions: ["pet", "pet", "feed", "play", "shower"],
      scene: "pet",
      title: "첫날, 손끝을 기억하다",
      body: "관찰 첫날, 모모는 낯선 섬을 한참 둘러보다가 주인의 손이 머리에 닿자 눈을 가늘게 감았다. 두 번째로 쓰다듬어 줄 때는 스스로 머리를 들이밀었다. 먹이를 받아먹은 뒤에는 공을 굴리는 주인 발치를 졸졸 따라다녔다. 첫인상치고는 꽤 사람을 잘 따르는 아이로 기록해 둔다.",
      inner: "이 손, 내일도 와 줄까?",
      mood: "행복",
    },
    {
      actions: ["pet", "pet", "pet", "feed", "poop"],
      scene: "pet",
      title: "그림자처럼 붙어 다니는 날",
      body: "오늘 모모는 주인이 움직이는 방향마다 반 박자 늦게 따라왔다. 세 번째로 쓰다듬어 주자 아예 그 자리에 배를 깔고 누웠다. 먹이를 줄 때도 먹이보다 주인 얼굴을 먼저 올려다보는 것이 인상적이었다. 조수의 소견: 이 리블리에게 가장 맛있는 간식은 관심인 듯하다.",
      inner: "먹는 것보다 옆에 있는 게 더 좋아.",
      mood: "행복",
    },
    {
      actions: ["pet", "feed", "decorate", "pet", "shower"],
      scene: "decorate",
      title: "새 꽃 화분과 모모의 망설임",
      body: "섬에 새 화분이 놓이자 모모는 잠깐 다가가 냄새를 맡았지만, 곧 주인 쪽으로 돌아왔다. 낯선 물건보다 익숙한 손이 더 궁금한 모양이다. 쓰다듬어 주는 동안 꼬리 끝이 작게 흔들렸다. 오후에는 화분 옆에서 주인을 기다리며 꾸벅꾸벅 졸았다.",
      inner: "꽃도 예쁘지만, 같이 보면 더 예쁠 텐데.",
      mood: "평온",
    },
    {
      actions: ["pet", "pet", "play", "feed", "poop"],
      scene: "play",
      title: "바람에 날린 공을 쫓아서",
      body: "바람이 세게 불어 공이 섬 끝까지 굴러갔다. 모모는 공을 물고 오다가도 몇 번이나 멈춰 서서 주인이 보고 있는지 확인했다. 두 번 쓰다듬어 준 뒤에야 다시 신나게 뛰어갔다. 칭찬이 모모의 연료라는 가설이 점점 굳어진다.",
      inner: "봤어? 내가 가져왔어!",
      mood: "신남",
    },
    {
      actions: ["pet", "pet", "pet", "feed", "shower"],
      scene: "pet",
      title: "비 오는 처마 밑의 기다림",
      body: "하루 종일 비가 내렸다. 모모는 비를 피해 처마 밑에 앉아 주인이 오는 길목만 바라보고 있었다. 주인이 나타나자 젖은 발로 달려와 손에 볼을 비볐고, 세 번을 쓰다듬어 줄 때까지 떨어지지 않았다. 먹이는 주인이 옆에 앉고 나서야 먹기 시작했다.",
      inner: "비 와도 와 줬네. 그럼 비도 괜찮아.",
      mood: "행복",
    },
    {
      actions: ["pet", "feed", "play", "pet", "poop"],
      scene: "play",
      title: "볕 좋은 날의 술래잡기",
      body: "비가 그치자 모모는 웅덩이를 첨벙첨벙 건너며 주인을 따라다녔다. 놀이 시간에는 공보다 주인 발뒤꿈치를 쫓는 데 더 열심이었다. 먹이를 먹고 나서는 쓰다듬어 달라고 손 밑으로 머리를 쏙 넣었다. 따라다니는 거리가 첫날보다 확실히 가까워졌다.",
      inner: "술래는 계속 내가 할래. 그래야 계속 따라가지.",
      mood: "신남",
    },
    {
      actions: ["pet", "pet", "feed", "nap", "shower"],
      scene: "nap",
      title: "일주일째, 자장가 속에서",
      body: "흐린 오후, 모모는 먹이를 다 먹고 주인 무릎 옆에 자리를 잡았다. 자장가가 시작되자 주인 소매 끝을 살짝 문 채로 잠이 들었다. 일주일의 기록을 돌아보면, 모모는 늘 무엇을 받았는지보다 누가 옆에 있었는지에 반응했다. 다정함이 이 아이의 가장 뚜렷한 성분으로 정제되었다.",
      inner: "꿈에서도 쓰다듬어 줘.",
      mood: "평온",
    },
  ],
);

// B: 먹이만 주고 자주 방치한 리블리
const kong = build(
  "kong",
  "콩이",
  "#c8f0dc",
  "#5cc79a",
  { affection: 30, appetite: 35, playful: 30, curious: 30, lazy: 30, tidy: 30 },
  [
    {
      actions: ["feed", "feed", "feed", "pet", "poop"],
      scene: "feed",
      title: "먹이 그릇 앞의 첫 만남",
      body: "관찰 첫날, 콩이는 주인보다 먹이 그릇을 먼저 알아봤다. 세 번의 먹이를 모두 남김없이 먹고, 빈 그릇을 코로 밀어 주인 앞에 가져다 놓았다. 쓰다듬어 주자 잠깐 얌전히 있었지만 시선은 계속 그릇에 가 있었다. 식욕이 매우 정직한 개체로 기록한다.",
      inner: "다음 그릇은 언제 와?",
      mood: "신남",
    },
    {
      actions: ["feed", "feed", "play", "poop"],
      scene: "play",
      title: "공보다 간식 주머니",
      body: "놀이 시간에 공을 던져 주었지만, 콩이는 공 대신 주인의 간식 주머니 쪽으로 걸어갔다. 먹이를 두 번 받은 뒤에야 마지못해 공을 한 번 굴렸다. 놀이 중에도 틈만 나면 주머니 냄새를 확인했다. 콩이에게 놀이는 간식으로 가는 우회로인 듯하다.",
      inner: "공놀이 끝나면 간식 주는 거 맞지?",
      mood: "배고픔",
    },
    {
      actions: [],
      scene: "alone",
      title: "아무도 오지 않은 맑은 날",
      body: "오늘은 주인이 섬에 오지 않았다. 콩이는 아침 내내 빈 그릇 옆을 서성이다가, 해가 높아지자 그늘에 누워 긴 낮잠을 잤다. 오후에 한 번 눈을 떠 그릇을 확인하고는 다시 잠들었다. 기다림보다는 체념에 가까운 느긋함이 관찰되었다.",
      inner: "흥, 자고 일어나면 오겠지.",
      mood: "나른함",
    },
    {
      actions: ["feed", "feed", "feed", "decorate", "poop"],
      scene: "feed",
      title: "새 의자는 간식 받침대?",
      body: "섬에 새 의자가 놓였다. 콩이는 의자 다리를 킁킁거리다가 그 위에 간식이 없다는 걸 확인하고 흥미를 잃었다. 먹이를 세 번 받는 동안은 바람이 불어도 꿈쩍하지 않았다. 어제의 빈 그릇을 보상받으려는 듯 먹는 속도가 유난히 빨랐다.",
      inner: "의자보다 밥상이 더 필요한데.",
      mood: "배고픔",
    },
    {
      actions: [],
      scene: "alone",
      title: "비 오는 날의 빈 그릇",
      body: "하루 종일 비가 내렸고, 주인은 오지 않았다. 콩이는 처마 밑에서 빗소리를 들으며 몸을 말고 누웠다. 가끔 고개를 들어 지난번 간식을 받던 자리를 바라봤지만, 다시 눈을 감았다. 배가 고픈 건지 심심한 건지, 콩이도 잘 모르는 얼굴이었다.",
      inner: "비 그치면 간식도 같이 내려왔으면.",
      mood: "시무룩",
    },
    {
      actions: ["feed", "feed", "feed", "poop"],
      scene: "feed",
      title: "돌아온 주인, 돌아온 식욕",
      body: "이틀 만에 주인이 왔다. 콩이는 반가운 기색을 보이기보다 먼저 그릇 앞에 가서 앉았다. 먹이를 세 번 받은 뒤에야 주인 곁으로 와서 잠깐 등을 기댔다가, 곧 햇볕 드는 자리로 옮겨 갔다. 반가움은 배가 부른 다음에야 표현하는 타입이다.",
      inner: "늦었으니까 한 그릇 더 줘야 해.",
      mood: "삐침",
    },
    {
      actions: ["feed", "feed", "nap"],
      scene: "nap",
      title: "배부른 오후의 긴 잠",
      body: "흐린 날, 콩이는 먹이 두 그릇을 비우고 주인의 자장가가 끝나기도 전에 잠들었다. 잠든 채로도 입을 오물거리는 걸 보니 꿈에서도 무언가를 먹는 모양이다. 일주일 동안 콩이는 먹을 때 가장 생기 있고, 혼자일 때 가장 느긋했다. 먹보와 느긋함, 두 성분이 비슷한 비율로 섞여 있다.",
      inner: "내일 아침 메뉴는 뭘까…",
      mood: "나른함",
    },
  ],
);

export function seedLivlys(): Record<string, Livly> {
  // 매번 새 객체를 돌려줘서 초기화 시 원본이 바뀌지 않게 한다
  return structuredClone({ momo, kong });
}
