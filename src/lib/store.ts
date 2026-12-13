"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  careBlock,
  computeStatus,
  computeTraits,
  endOfDayNotes,
  countActions,
  isDiaryScene,
  parkMeetOf,
  topTraits,
  weatherForDay,
  yesterdaySummary,
  type ActionKey,
  type Diary,
  type DiaryRequest,
  type DiaryScene,
  type ParkMeet,
  type Livly,
} from "./livly";
import { seedLivlys } from "./seed";


type State = {
  livlys: Record<string, Livly>;
  activeId: string;
  generating: boolean;
  lastError: string | null;
  setActive: (id: string) => void;
  gems: number;
  /** 돌봄 실행. 할 수 없으면 이유를 돌려준다 */
  care: (action: ActionKey, meet?: ParkMeet) => string | null;
  addGems: (n: number) => void;
  undo: () => void;
  endDay: () => Promise<Diary | null>;
  reset: () => void;
};

export const useLivly = create<State>()(
  persist(
    (set, get) => ({
      livlys: seedLivlys(),
      activeId: "momo",
      generating: false,
      lastError: null,
      gems: 0,

      setActive: (id) => set({ activeId: id }),

      care: (action, meet) => {
        const { livlys, activeId } = get();
        const l = livlys[activeId];
        const block = careBlock(action, computeStatus(l.baseTraits, l.logs, l.day));
        if (block) return block;
        if (action === "park") {
          if (parkMeetOf(l.logs, l.day)) return "공원은 하루에 한 번만 갈 수 있어요";
          if (!meet) return "공원에서 만날 친구를 골라 주세요";
        }
        const log = action === "park" ? { day: l.day, action, at: Date.now(), meet } : { day: l.day, action, at: Date.now() };
        set({
          livlys: {
            ...livlys,
            [activeId]: { ...l, logs: [...l.logs, log] },
          },
        });
        return null;
      },

      addGems: (n) => set({ gems: get().gems + n }),

      undo: () => {
        const { livlys, activeId } = get();
        const l = livlys[activeId];
        const idx = l.logs.findLastIndex((x) => x.day === l.day);
        if (idx < 0) return;
        set({ livlys: { ...livlys, [activeId]: { ...l, logs: l.logs.filter((_, i) => i !== idx) } } });
      },

      endDay: async () => {
        const { livlys, activeId, generating } = get();
        if (generating) return null;
        const l = livlys[activeId];
        const todayLogs = l.logs.filter((x) => x.day === l.day);
        const absent = todayLogs.length === 0;
        // 하루가 끝난 뒤의 성격 (미접속 패널티 포함)
        const traits = computeTraits(l.baseTraits, l.logs, l.day + 1);
        const top = topTraits(traits);
        const now = computeStatus(l.baseTraits, l.logs, l.day);
        const notes = endOfDayNotes(now.satiety, now.smell, absent).map((x) => x.note);
        const met = parkMeetOf(l.logs, l.day);
        const req: DiaryRequest = {
          name: l.name,
          day: l.day,
          weather: weatherForDay(l.day),
          topTraits: top,
          traits,
          actions: countActions(todayLogs),
          absent,
          yesterday: yesterdaySummary(l.diaries),
          notes,
          park: met ? { name: met.name, top: met.top, shared: met.shared } : null,
        };

        set({ generating: true, lastError: null });
        try {
          const res = await fetch("/api/diary", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(req),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
          const scene: DiaryScene | undefined = isDiaryScene(data.diary.scene) ? data.diary.scene : undefined;
          const diary: Diary = {
            ...data.diary,
            day: l.day,
            weather: req.weather,
            topTraits: top,
            scene,
            sceneCount: scene && scene !== "alone" ? req.actions[scene] : undefined,
            friend: met ? { name: met.name, color: met.color, accent: met.accent, shared: met.shared.length } : undefined,
          };
          const cur = get().livlys[activeId];
          set({
            livlys: { ...get().livlys, [activeId]: { ...cur, day: cur.day + 1, diaries: [...cur.diaries, diary] } },
            generating: false,
            lastError: data.warning ?? null,
          });
          return diary;
        } catch (e) {
          set({ generating: false, lastError: e instanceof Error ? e.message : String(e) });
          return null;
        }
      },

      reset: () => set({ livlys: seedLivlys(), activeId: "momo", lastError: null, generating: false, gems: 0 }),
    }),
    {
      // v2: 깔끔함·포만도·냄새가 추가되어 이전 저장분과 호환되지 않는다
      name: "livly-diary-v2",
      partialize: (s) => ({ livlys: s.livlys, activeId: s.activeId, gems: s.gems }),
      // 1: 일지에 그림 장면(scene)이 추가됨. 이미 저장된 시드 일지에는 새 시드의 장면을 채워 넣는다.
      version: 1,
      migrate: (persisted, version) => {
        const state = persisted as Pick<State, "livlys" | "activeId" | "gems">;
        if (version < 1 && state?.livlys) {
          const fresh = seedLivlys();
          for (const l of Object.values(state.livlys)) {
            for (const d of l.diaries) {
              const seeded = fresh[l.id]?.diaries.find((x) => x.day === d.day);
              if (d.source === "seed" && !d.scene && seeded) {
                d.scene = seeded.scene;
                d.sceneCount = seeded.sceneCount;
              }
            }
          }
        }
        return state;
      },
    },
  ),
);

/** localStorage 복원이 끝났는지 (SSR 결과와 어긋나는 깜빡임 방지) */
export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useLivly.persist.onFinishHydration(cb),
    () => useLivly.persist.hasHydrated(),
    () => false,
  );
}
