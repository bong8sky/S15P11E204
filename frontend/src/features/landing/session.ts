/**
 * 인트로를 이 탭에서 이미 지났는지.
 *
 * 메인(`/`)으로 들어온 비로그인 방문자에게만 인트로를 한 번 보여주기 위한 기록이다.
 * 판정에 쓰는 곳은 `RouteGuards`의 메인 분기 **한 곳뿐**이고, `/welcome`을 직접 열거나
 * 뒤로가기로 돌아왔을 때는 이 기록을 보지 않는다 — 주소로 명시한 방문까지 막으면
 * 로그인 화면에서 뒤로가기를 눌렀을 때 빈 화면이 된다.
 *
 * "봤다"뿐 아니라 **"이 탭에서 로그인한 적이 있다"**도 여기 기록된다(main.tsx의 토큰 경계).
 * 이 조건이 없으면 쿠키로 자동 복구된 사용자는 인트로를 본 적이 없으므로, 피드를 보다
 * 세션이 끊기는 순간 로그인 화면 대신 인트로가 튀어나온다.
 *
 * sessionStorage인 이유는 탭을 닫으면 잊혀야 해서다. localStorage면 한 번 본 사람은
 * 몇 달 뒤에 다시 와도 인트로를 영영 못 본다.
 */
const INTRO_DONE_KEY = 'hw:intro-done'

export function isIntroDone() {
  try {
    return sessionStorage.getItem(INTRO_DONE_KEY) === 'true'
  } catch {
    // 스토리지가 막힌 환경에서는 "아직 안 지났다"로 본다 — 인트로를 한 번 더 보는 쪽이
    // 로그인 화면으로 곧장 튕기는 것보다 덜 이상하다.
    return false
  }
}

export function markIntroDone() {
  try {
    sessionStorage.setItem(INTRO_DONE_KEY, 'true')
  } catch {
    // 기록에 실패해도 이번 진입의 흐름은 그대로 이어진다.
  }
}
