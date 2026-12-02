import type {CSSProperties} from "react";
import type {CardSide} from "../../camera/projectComposition.ts";
import {CARD_SIDE_MARGIN_REM, SIDE_CARD_DEFAULT} from "../../camera/stopComposition.ts";

/** 옆 카드 본문 글자 크기(rem). 125% 배율에서 17.5px. 사용자가 직접 지정한 값(2026-12-02) */
export const SIDE_TEXT_REM = 0.875;

/** 옆 카드(가로 화면)의 폭과 가장자리 여백. 카메라 구도 계산과 같은 값(SIDE_CARD_DEFAULT)이어야 액자가 카드가 비운 영역 가운데에 앉는다. */
export function sideCardStyle(stacked: boolean, side: CardSide): CSSProperties | undefined {
    if (stacked) return undefined;
    return {
        width: `min(${SIDE_CARD_DEFAULT.rem}rem, calc(100vw - ${SIDE_CARD_DEFAULT.edgeRem + CARD_SIDE_MARGIN_REM}rem))`,
        [side]: `${SIDE_CARD_DEFAULT.edgeRem}rem`,
    };
}

/** 카드 글자 색 (크림 카드 위에서는 ink-900 본문, ink-500 보조만 쓴다. 대비율 15.5 / 5.3) */
export const CARD_TEXT = {
    sub: "text-ink-500",
    divider: "border-cream-200/80",
    chip: "bg-cream-100/70 text-ink-800",
    primary: "bg-accent text-ink-900 hover:brightness-95",
    secondary: "border border-ink-900/70 text-ink-900 hover:bg-ink-900 hover:text-cream-50",
    back: "bg-cream-100/70 text-ink-900 hover:bg-cream-200",
} as const;
