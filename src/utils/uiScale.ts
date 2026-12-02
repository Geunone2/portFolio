/**
 * 화면 크기 배율
 *
 * UI 크기(글자, 카드 폭, 여백)는 모두 rem 이라 루트 글꼴 크기 하나로 한꺼번에 키울 수 있다.
 * MacBook Air(1440×900)에서 기본 크기가 작아 보여 배율을 1.25 로 정했다.
 * 사용자의 브라우저 글꼴 설정을 존중하려고 px 가 아니라 퍼센트(%)로 지정한다.
 *
 * 배율은 넓은 화면에서만 전부 적용한다. 좁아질수록 카드가 화면을 덮으므로 1280px 이하에서는 줄여 768px 에서 1배로 만든다.
 * (이 선형 구간은 CSS 만으로 정확히 표현하기 어려워 resize 때마다 계산해 html 의 font-size 에 쓴다.)
 * 카드 구도 계산은 루트 글꼴 크기(rem)를 읽어서 이 크기를 그대로 따라간다.
 */
export const UI_SCALE = 1.25;
/** 이 너비 이상에서 배율 전부 적용 / 이 너비 이하에서는 1배 (사이는 선형) */
const FULL_WIDTH = 1280;
const NONE_WIDTH = 768;

/** 화면 너비에 따라 실제로 적용하는 배율 */
export function effectiveUiScale(width: number, requested: number = UI_SCALE): number {
    if (width >= FULL_WIDTH) return requested;
    if (width <= NONE_WIDTH) return 1;
    return 1 + (requested - 1) * ((width - NONE_WIDTH) / (FULL_WIDTH - NONE_WIDTH));
}

function apply() {
    document.documentElement.style.fontSize = `${(effectiveUiScale(window.innerWidth) * 100).toFixed(2)}%`;
}

/** 루트 글꼴 크기를 배율에 맞추고 창 크기가 바뀔 때마다 다시 맞춘다. 반환값으로 원래대로 되돌린다. */
export function installUiScale(): () => void {
    const root = document.documentElement;
    const previous = root.style.fontSize;
    apply();
    window.addEventListener("resize", apply);
    return () => {
        window.removeEventListener("resize", apply);
        root.style.fontSize = previous;
    };
}
