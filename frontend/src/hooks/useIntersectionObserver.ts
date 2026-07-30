import { useEffect, useRef, useState } from 'react'

/**
 * 무한 스크롤용. 반환한 ref를 붙인 요소가 화면에 보이면 isIntersecting이 true가 된다.
 * 리스트 맨 아래에 빈 sentinel div를 두고 이 값을 지켜보다가 true가 되면 다음 페이지를 부른다.
 */
export function useIntersectionObserver<T extends Element>(
  options?: IntersectionObserverInit,
) {
  const ref = useRef<T | null>(null)
  const [isIntersecting, setIsIntersecting] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    const observer = new IntersectionObserver(([entry]) => {
      setIsIntersecting(entry.isIntersecting)
    }, options)

    observer.observe(node)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options?.root, options?.rootMargin, options?.threshold])

  return { ref, isIntersecting }
}
