import type {Viewport} from "./projectComposition.ts";

/**
 * 지금 화면 크기와 루트 글꼴 크기(px). 카드 구도 계산에 넘긴다.
 * 루트 글꼴 크기는 utils/uiScale.ts 가 화면 폭에 맞춰 정한 값이라, 카드 CSS(rem)와 구도 계산이 같은 크기를 보게 된다.
 */
export function currentViewport(): Viewport {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return {width: window.innerWidth, height: window.innerHeight, rem: Number.isFinite(rem) && rem > 0 ? rem : 16};
}
