import { Client, type IMessage } from '@stomp/stompjs'
import { useSyncExternalStore } from 'react'

/**
 * 앱 전역 STOMP 연결 1개를 관리한다 (CLAUDE.md 규칙 5 — 컴포넌트·페이지 단위로 새로
 * 만들지 않는다). main.tsx가 useAuthStore의 accessToken 변화(null↔값)를 구독해서
 * connectStomp/disconnectStomp를 호출한다 — 특정 페이지 마운트에 묶지 않는 이유는,
 * 로그인 직후 온보딩(/settings/profile)처럼 사이드바(AppLayout) 밖에서도 연결이
 * 유지돼야 하기 때문이다.
 *
 * ⚠️ 백엔드에 /ws 엔드포인트가 아직 없다 — 이 파일은 명세(WebSocket 연결 수립) 기준으로
 * 미리 짜둔 것이고, 실제로 연결 테스트는 못 해봤다. 백엔드가 뜨면 제일 먼저 확인할 것.
 */

const MAX_RECONNECT_ATTEMPTS = 5
const INITIAL_RECONNECT_DELAY_MS = 1000

export type StompConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'failed'

type StatusListener = (status: StompConnectionStatus) => void
type PersonalMessageListener = (payload: unknown) => void

let client: Client | null = null
let reconnectAttempt = 0
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let status: StompConnectionStatus = 'idle'

const statusListeners = new Set<StatusListener>()
// 개인 큐는 채팅·알림이 payload 종류로 나눠 같이 쓴다 — 각 feature가 여기 등록해서 받는다.
const personalMessageListeners = new Set<PersonalMessageListener>()

function setStatus(next: StompConnectionStatus) {
  status = next
  statusListeners.forEach((listener) => listener(status))
}

function socketUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${protocol}://${window.location.host}/ws`
}

function subscribePersonalQueue() {
  client?.subscribe('/user/queue/updates', (message: IMessage) => {
    try {
      const payload: unknown = JSON.parse(message.body)
      personalMessageListeners.forEach((listener) => listener(payload))
    } catch {
      // 파싱 안 되는 프레임은 무시 — 리스너 하나가 죽는다고 나머지까지 끊기면 안 된다.
    }
  })
}

function scheduleReconnect(accessToken: string) {
  if (reconnectAttempt >= MAX_RECONNECT_ATTEMPTS) {
    setStatus('failed') // 더 이상 자동 재시도 안 함 — UI가 "새로고침 해주세요" 안내.
    return
  }
  setStatus('reconnecting')
  const delay = INITIAL_RECONNECT_DELAY_MS * 2 ** reconnectAttempt // 1s→2s→4s→8s→16s
  reconnectAttempt += 1
  reconnectTimer = setTimeout(() => connectStomp(accessToken), delay)
}

/**
 * 전역 연결을 수립한다. 이미 연결(시도) 중이면 아무 것도 안 한다 — 여러 곳에서 실수로
 * 중복 호출해도 안전하다.
 */
export function connectStomp(accessToken: string) {
  if (client) return

  setStatus(reconnectAttempt > 0 ? 'reconnecting' : 'connecting')

  client = new Client({
    brokerURL: socketUrl(),
    // STOMP CONNECT 프레임 헤더로 인증한다 — HTTP Authorization 헤더가 아니다.
    // 핸드셰이크(HTTP Upgrade) 요청 자체엔 브라우저가 커스텀 헤더를 못 붙이기 때문.
    connectHeaders: { Authorization: `Bearer ${accessToken}` },
    // 내장 재연결(고정 딜레이) 대신 지수 백오프를 직접 제어하려고 끈다.
    reconnectDelay: 0,
    onConnect: () => {
      reconnectAttempt = 0
      setStatus('connected')
      subscribePersonalQueue()
    },
    onStompError: () => {
      // CONNECT 검증 실패(토큰 만료 등). 재발급은 이 모듈의 책임이 아니라서(순환 의존
      // 방지 — api/client.ts가 이미 재발급을 담당) 여기서는 연결만 정리한다. 다음
      // connectStomp() 호출(재발급 성공 후 등) 때 새 토큰으로 다시 시도된다.
      client?.deactivate()
      client = null
    },
    onWebSocketClose: () => {
      // status가 'idle'이면 disconnectStomp()로 의도된 종료 — 재연결 안 한다.
      if (status !== 'idle') scheduleReconnect(accessToken)
    },
  })

  client.activate()
}

/** 로그아웃 시 호출. 재연결 타이머를 멈추고 연결을 정리한다. */
export function disconnectStomp() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  setStatus('idle') // onWebSocketClose가 재연결을 안 걸도록 deactivate 전에 먼저 바꾼다.
  client?.deactivate()
  client = null
  reconnectAttempt = 0
}

/** 개인 큐 메시지 콜백 등록. 구독 해제 함수를 돌려준다. */
export function onPersonalMessage(listener: PersonalMessageListener): () => void {
  personalMessageListeners.add(listener)
  return () => personalMessageListeners.delete(listener)
}

function subscribeStatus(listener: StatusListener): () => void {
  statusListeners.add(listener)
  return () => statusListeners.delete(listener)
}

/** 연결 상태 구독 — 5회 재연결 실패("failed") 시 안내 배너 등에 쓴다. */
export function useStompConnectionStatus(): StompConnectionStatus {
  return useSyncExternalStore(subscribeStatus, () => status)
}
