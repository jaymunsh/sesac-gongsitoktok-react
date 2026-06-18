// ============================================================
// 무한 스크롤 커스텀 훅
// - IntersectionObserver로 하단 sentinel 요소를 감시
// - sentinel이 뷰포트에 들어오면 onIntersect 콜백 호출
// - MyPage, ChatHistoryPage의 TanStack Query fetchNextPage와 연결
//
// [사용법]
// const sentinelRef = useInfiniteScroll({
//   onIntersect: fetchNextPage,
//   hasNextPage,
//   isLoading: isFetchingNextPage,
// });
// return <div ref={sentinelRef} />  ← 리스트 맨 아래에 배치
// ============================================================

import { useEffect, useRef, useCallback } from 'react';

interface UseInfiniteScrollOptions {
  onIntersect: () => void;  // 스크롤 하단 도달 시 실행 (fetchNextPage)
  hasNextPage: boolean;     // 더 불러올 데이터가 있는지
  isLoading: boolean;       // 로딩 중이면 observer 일시 중지
}

export function useInfiniteScroll({
  onIntersect,
  hasNextPage,
  isLoading,
}: UseInfiniteScrollOptions) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const handleIntersect = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (entry.isIntersecting && hasNextPage && !isLoading) {
        onIntersect();
      }
    },
    [onIntersect, hasNextPage, isLoading],
  );

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(handleIntersect, {
      threshold: 0.1,  // 10%만 보여도 트리거
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, [handleIntersect]);

  return sentinelRef;
}
