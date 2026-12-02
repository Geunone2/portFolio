import {useCallback, useEffect, useState} from "react";

/**
 * 카드 안에서 내용이 잘려 스크롤해야 할 때 "아래에 더 있다"를 알려 주기 위한 상태.
 * [more, attach, onScroll] 을 돌려준다. 스크롤 영역에 ref={attach} onScroll={onScroll} 을 달고 `more` 로 안내를 보인다.
 * 영역이나 안쪽 내용의 크기가 바뀌면 ResizeObserver 가 다시 계산한다. (처음 관찰을 시작할 때도 한 번 불린다)
 */
export function useScrollMore() {
    const [node, setNode] = useState<HTMLElement | null>(null);
    const [more, setMore] = useState(false);
    const update = useCallback((target: HTMLElement) => {
        setMore(target.scrollTop + target.clientHeight < target.scrollHeight - 2);
    }, []);
    useEffect(() => {
        if (!node) return;
        const observer = new ResizeObserver(() => update(node));
        observer.observe(node);
        Array.from(node.children).forEach((child) => observer.observe(child));
        return () => observer.disconnect();
    }, [node, update]);
    return [more, setNode, (event: {currentTarget: HTMLElement}) => update(event.currentTarget)] as const;
}
