/** 하루 커밋 수 → 잔디 밀도 레벨 (0~5, GitHub 스타일 6단계). */
export function levelOf(count: number): 0 | 1 | 2 | 3 | 4 | 5 {
  return count <= 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 8 ? 3 : count <= 12 ? 4 : 5
}
