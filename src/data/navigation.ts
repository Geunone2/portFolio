import type {Stop, Waypoint} from "../camera/stops.ts";

/** 상단 메뉴 항목. 순서는 휠/키보드 정류장 이동 순서(WAYPOINT_ORDER)와 같다. */
export const NAV_ITEMS = ["Home", "About", "Works", "Contact"] as const;
export type NavItem = (typeof NAV_ITEMS)[number];

/** 메뉴 항목을 누르면 가는 정류장. Works 는 구간의 첫 정류장인 입구로 간다. */
export const NAV_WAYPOINT: Record<NavItem, Waypoint> = {Home: "start", About: "about", Works: "entrance", Contact: "end"};

/** 메뉴 강조는 지금 있는 정류장이 속한 항목을 따른다. (프로젝트 화면도 Works) */
export const STOP_NAV: Record<Stop, NavItem> = {
    start: "Home", about: "About", entrance: "Works", hub: "Works", project: "Works", corridorEnd: "Works", end: "Contact",
};

/** 메뉴 구간별 정류장. 진행 표시("01 / 03")가 구간 안에서 몇 번째 정류장인지 보여주는 데 쓴다. */
const SECTION_STOPS: Record<NavItem, readonly Waypoint[]> = {
    Home: ["start"], About: ["about"], Works: ["entrance", "hub", "corridorEnd"], Contact: ["end"],
};

/** 진행 표시. 정류장이 하나뿐인 구간과 프로젝트 화면에서는 null (표시하지 않는다) */
export function sectionProgressOf(stop: Stop): {index: number; total: number} | null {
    if (stop === "project") return null;
    const stops = SECTION_STOPS[STOP_NAV[stop]];
    const index = stops.indexOf(stop);
    return stops.length > 1 && index >= 0 ? {index: index + 1, total: stops.length} : null;
}
