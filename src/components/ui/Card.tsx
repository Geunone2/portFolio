import type {ReactNode} from "react";
import {FaChevronDown} from "react-icons/fa";
import type {CardSide} from "../../camera/projectComposition.ts";
import {useScrollMore} from "../../hooks/useScrollMore.ts";
import {sideCardStyle} from "./cardStyle.ts";

interface CardProps {
    label: string;
    /** 가로 화면에서 카드가 서는 쪽 */
    side: CardSide;
    /** 모바일/세로 화면: 아래 시트 */
    stacked: boolean;
    /** 도착한 뒤에 true. 보이지 않는 동안에는 초점·클릭을 받지 않는다. */
    visible: boolean;
    children: ReactNode;
}

/**
 * 카드 껍데기. 가로 화면은 옆 카드(side 쪽, 폭 30rem), 세로·모바일 화면은 아래 시트다. 시트 최대 높이(50vh)는 도착 구도 계산의
 * SHEET_MAX_HEIGHT_VH 와 같은 값이어야 한다.
 *
 * 옆 카드는 화면 오른쪽 위 메뉴(아래 끝 약 4.4rem)와 겹치지 않도록 메뉴 아래(4.75rem)부터 화면 아래 여백(1.5rem)까지의 띠 안에
 * 세로 가운데로 놓는다. 띠의 가운데는 화면 가운데보다 (4.75 - 1.5) / 2 = 1.625rem 아래다. (1440×900 에서 카드 안 스크롤이 생기지 않는 높이)
 * 내용이 잘리면 얇은 금색 스크롤바와 "아래로 스크롤" 안내가 보인다.
 */
export default function Card({label, side, stacked, visible, children}: CardProps) {
    const [more, attach, onScroll] = useScrollMore();
    const position = stacked
        ? "inset-x-0 bottom-0 w-full max-h-[50vh] rounded-t-card p-5 tablet:p-6"
        : `top-[calc(50%+1.625rem)] w-[30rem] max-h-[calc(100vh-6.25rem)] -translate-y-1/2 rounded-card px-8 py-5 tablet:w-[26rem] tablet:p-6 ${side === "right" ? "right-8" : "left-8"}`;

    // text-left: 가운데 정렬을 받지 않는다. break-keep: 한글을 어절 단위로 줄바꿈한다. ("게임입/니다" 처럼 어절 중간에서 끊기지 않게)
    return (
        <section
            aria-label={label}
            ref={attach}
            onScroll={onScroll}
            inert={!visible}
            className={`fixed z-20 overflow-y-auto break-keep border border-cream-200/70 bg-cream-50 text-left text-ink-900 shadow-card
                [scrollbar-color:var(--color-accent)_transparent] [scrollbar-width:thin] transition-opacity duration-500 motion-reduce:transition-none ${
                visible ? "opacity-100" : "pointer-events-none opacity-0"
            } ${position}`}
            style={sideCardStyle(stacked, side)}
        >
            {children}
            <ScrollMoreHint show={more} />
        </section>
    );
}

/** 카드 아래에 붙어 따라다니는 "아래로 스크롤" 알약. 장식이라 스크린 리더와 마우스에서는 숨긴다. */
function ScrollMoreHint({show}: {show: boolean}) {
    return (
        <div aria-hidden="true" className="pointer-events-none sticky bottom-3 h-0">
            <div
                className={`absolute inset-x-0 bottom-0 flex justify-center transition-opacity duration-300 motion-reduce:transition-none ${
                    show ? "opacity-100" : "opacity-0"
                }`}
            >
                <span className="flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-ink-900 shadow-card">
                    아래로 스크롤
                    <FaChevronDown className="text-[0.65rem] motion-safe:animate-bounce" />
                </span>
            </div>
        </div>
    );
}
