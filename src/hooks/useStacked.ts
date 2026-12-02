import {useSyncExternalStore} from "react";
import {STACKED_MEDIA_QUERY} from "../camera/projectComposition.ts";

const subscribe = (onChange: () => void) => {
    const query = window.matchMedia(STACKED_MEDIA_QUERY);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
};
const getSnapshot = () => window.matchMedia(STACKED_MEDIA_QUERY).matches;

/**
 * 카드를 아래 시트로 깔지 여부(모바일 또는 세로 화면).
 * 카메라 도착 구도 계산(projectComposition)과 같은 미디어 쿼리를 써서 화면과 구도가 어긋나지 않게 한다.
 */
export function useStacked(): boolean {
    return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
