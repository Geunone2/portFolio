import type {Stop, Waypoint} from "../../camera/stops.ts";
import {NAV_ITEMS, STOP_NAV, navWaypoint, sectionProgressOf} from "../../data/navigation.ts";

interface MenuBarProps {
    stop: Stop;
    /** 세로·모바일 화면: Works 가 입구 대신 가운데로 간다 */
    stacked: boolean;
    /** 메뉴 항목을 눌렀을 때 정류장으로 이동 */
    onGoTo: (waypoint: Waypoint) => void;
}

/**
 * 상단 메뉴 (Home / About / Works / Contact)
 *
 * 활성 항목은 크림 글자 + 금색 밑줄, 비활성 항목은 검정(밝은 천장 위에서 읽히도록). 강조는 지금 있는 정류장이 속한 항목을 따른다.
 * 오른쪽에 Works 구간의 진행 표시("01 / 03")가 붙는다(모바일은 숨김).
 * 모바일에서는 오른쪽 위 Credits 자리를 비워 두고 가로로 스크롤된다.
 */
export default function MenuBar({stop, stacked, onGoTo}: MenuBarProps) {
    const activeNav = STOP_NAV[stop];
    const progress = sectionProgressOf(stop);

    return (
        <nav
            aria-label="카테고리"
            className="fixed top-6 right-6 z-20 flex items-center gap-1 text-cream-50
                mobile:top-4 mobile:left-4 mobile:right-[4.25rem] mobile:overflow-x-auto"
        >
            {NAV_ITEMS.map((item) => (
                <button
                    key={item}
                    type="button"
                    aria-current={item === activeNav ? "location" : undefined}
                    onClick={() => onGoTo(navWaypoint(item, stacked))}
                    className={`border-b-2 px-4 py-2 font-display text-base font-semibold tracking-wide transition-colors
                        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream-50
                        mobile:px-3 mobile:text-sm max-[359px]:px-2! ${
                        item === activeNav
                            ? "border-accent text-cream-50"
                            : "border-transparent text-ink-900 hover:text-ink-900/65"
                    }`}
                >
                    {item}
                </button>
            ))}
            {progress && (
                <span
                    aria-label={`${activeNav} ${progress.index} / ${progress.total}`}
                    className="ml-4 text-sm font-semibold text-cream-50/80 mobile:hidden"
                >
                    {String(progress.index).padStart(2, "0")} / {String(progress.total).padStart(2, "0")}
                </span>
            )}
        </nav>
    );
}
