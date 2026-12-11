import type {Stop} from "../camera/stops.ts";

/** 직무. Home 과 About 카드가 같이 쓴다. */
export const ROLE = "Frontend Developer";

/** Home 문구 (카피 확정 2026-12-02). 인사말 아래 큰 제목이 한 줄 소개를 겸한다(이름 "박근원"은 이 문장 안에만 나온다). */
export const HOME_GREETING = "안녕하세요";
/** 큰 제목은 쉼표 뒤에서 줄을 바꾼다. 스크린리더에는 한 문장으로 읽힌다. */
export const HOME_TAGLINE_LINES = ["견고한 기반을 만드는 개발자,", "박근원입니다."] as const;

const WORKS_DRAG_HINT = "좌우로 드래그해 둘러보고, 액자를 클릭해 프로젝트를 확인해보세요";
/** 세로·모바일 화면의 가운데(hub) 윗줄. 터치 화면이라 "클릭" 대신 "눌러보세요"로, 좁은 화면에서 한 줄에 들어가게 짧게 했다. (2026-12-11 사용자 결정) */
const HUB_DRAG_HINT = "좌우로 드래그해 액자를 찾아 눌러보세요";

/**
 * 정류장별 안내 알약의 윗줄(드래그·클릭 안내). 문구는 2026-12-02 사용자가 확정했다.
 * 윗줄과 아랫줄이 모두 없는 정류장(About, 가운데, 길목 끝)에는 알약을 그리지 않는다. (가운데는 STACKED_DRAG_HINT 참고)
 */
export const DRAG_HINT: Partial<Record<Stop, string>> = {
    start: "좌우로 드래그해 둘러볼 수 있습니다",
    entrance: WORKS_DRAG_HINT,
};

/**
 * 세로·모바일 화면에서만 보이는 윗줄. 이 화면에서는 Works 가 입구 대신 가운데로 가므로(worksWaypoint)
 * 가운데에도 안내를 둔다. (2026-12-03 사용자 결정) 문구는 입구와 달리 HUB_DRAG_HINT 를 쓴다. (2026-12-11 사용자 결정)
 */
export const STACKED_DRAG_HINT: Partial<Record<Stop, string>> = {
    hub: HUB_DRAG_HINT,
};

/** 아랫줄(스크롤/키보드 안내). 첫 정류장은 앞으로만, 마지막 정류장은 뒤로만 갈 수 있다. */
export const NAV_HINT: Partial<Record<Stop, string>> = {
    start: "스크롤 또는 ↑↓ 키로 이동 · ←→ 키로 둘러보기",
    entrance: "스크롤 또는 ↑↓ 키로 이동 · ←→ 키로 둘러보기",
    end: "스크롤을 올리거나 ↑ 키로 돌아가기",
};
