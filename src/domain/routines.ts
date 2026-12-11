export type StepKind = "breath" | "move" | "story" | "reflect" | "prepare";
export type RoutineStep = {
  kind: StepKind;
  label: string;
  seconds: number;
};

export const routines = {
  A: {
    state: "머리가 복잡해요",
    title: "머릿속 한 칸 비우기",
    steps: [
      { kind: "breath", label: "숨을 천천히 고르기", seconds: 60 },
      { kind: "prepare", label: "할 일을 한 문장으로 좁히기", seconds: 60 },
    ],
  },
  B: {
    state: "집중이 흩어져요",
    title: "흩어진 집중 모으기",
    steps: [
      { kind: "reflect", label: "방해되는 생각 적기", seconds: 60 },
      { kind: "move", label: "자리에서 일어나 몸 풀기", seconds: 60 },
      { kind: "prepare", label: "첫 행동 하나 정하기", seconds: 60 },
    ],
  },
  C: {
    state: "마음이 무거워요",
    title: "지금 기분 살피기",
    steps: [
      { kind: "breath", label: "숨을 편한 속도로 쉬기", seconds: 60 },
      { kind: "reflect", label: "현재 감정 기록하기", seconds: 90 },
      { kind: "prepare", label: "지금 할 수 있는 작은 일 고르기", seconds: 30 },
    ],
  },
  D: {
    state: "새로운 생각이 필요해요",
    title: "이야기로 시선 돌리기",
    steps: [
      { kind: "story", label: "짧은 이야기 읽기", seconds: 60 },
      { kind: "reflect", label: "떠오른 아이디어 메모하기", seconds: 60 },
    ],
  },
  E: {
    state: "몸이 굳은 것 같아요",
    title: "걸으며 리듬 찾기",
    steps: [
      { kind: "move", label: "가볍게 5분 걷기", seconds: 300 },
      { kind: "prepare", label: "돌아와서 할 첫 행동 정하기", seconds: 60 },
    ],
  },
} as const satisfies Record<string, { state: string; title: string; steps: readonly RoutineStep[] }>;

export type RoutineId = keyof typeof routines;
export const routineIds = Object.keys(routines) as RoutineId[];
