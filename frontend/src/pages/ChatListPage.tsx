import { Outlet } from 'react-router-dom'
import ChatRoomList from '@/features/chat/components/ChatRoomList'

/**
 * 채팅 화면 레이아웃 — 좌측 목록(고정폭) + 우측 대화(Outlet).
 * 목록은 방을 골라도 그대로 남아있고, 우측만 ChatEmptyState ↔ ChatRoomPage로 바뀐다.
 */
export default function ChatListPage() {
  return (
    <div className="bg-surface flex h-svh">
      <aside className="border-line bg-surface w-72 shrink-0 border-r md:w-80">
        <ChatRoomList />
      </aside>
      <main className="bg-surface min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  )
}
