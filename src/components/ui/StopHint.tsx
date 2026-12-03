import {isFixedView} from "../../camera/stopComposition.ts";
import type {Stop} from "../../camera/stops.ts";
import {DRAG_HINT, NAV_HINT, STACKED_DRAG_HINT} from "../../data/siteCopy.ts";

interface StopHintProps {
    stop: Stop;
    /** 세로·모바일 화면: 가운데(hub)에도 드래그 안내가 보인다 */
    stacked: boolean;
    /** 카메라가 도착한 상태인지. 안내는 도착한 뒤에만 보인다. */
    settled: boolean;
}

/**
 * 안내 알약 (화면 위쪽 가운데)
 *
 * 정류장마다 있는 줄만 보인다. 윗줄(드래그·클릭 안내)이 있으면 아랫줄(스크롤/키보드 안내)은 작은 글씨로 아래에 붙고,
 * 윗줄이 없으면 아랫줄이 본문이 된다. 둘 다 없는 정류장과 프로젝트 화면에서는 그리지 않는다.
 * 모바일에서는 윗줄만 보이고(아랫줄은 휠·키보드가 있는 환경용), 시점이 고정된 정류장(끝)에서는 숨는다.
 */
export default function StopHint({stop, stacked, settled}: StopHintProps) {
    const drag = DRAG_HINT[stop] ?? (stacked ? STACKED_DRAG_HINT[stop] : undefined);
    const nav = NAV_HINT[stop];
    if (stop === "project" || !settled || (!drag && !nav)) return null;

    return (
        <div
            className={`pointer-events-none fixed top-20 left-1/2 z-20 -translate-x-1/2 rounded-3xl bg-ink-900/70 px-5 py-2.5 text-center text-sm text-cream-50 ring-1 ring-cream-50/20 backdrop-blur
                mobile:top-24 mobile:w-max mobile:max-w-[calc(100vw-2rem)] mobile:rounded-full mobile:px-4 mobile:py-2 mobile:text-xs
                ${isFixedView(stop) ? "mobile:hidden" : ""}`}
        >
            {drag && <p>{drag}</p>}
            {nav && <p className={drag ? "mt-0.5 text-xs text-cream-50/70 mobile:hidden" : ""}>{nav}</p>}
        </div>
    );
}
