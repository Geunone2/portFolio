import type {ProjectKey} from "../camera/stops.ts";

/** 이력서·포트폴리오 사이트. 프로젝트별 개요 글은 `${PORTFOLIO_SITE}/portfolio/<프로젝트>` 에 있다. */
const PORTFOLIO_SITE = "https://geunone2.github.io";

/** 프로젝트 카드 하나의 문구. 액자 메시와 시점은 camera/stops.ts 에 있다. */
interface WorkInfo {
    name: string;
    period: string;
    team: string;
    summary: string;
    /** 내가 한 일. 포트폴리오 사이트의 담당·성과 문장을 줄인 것이다. (수치와 조건은 그대로 둔다) */
    contributions: readonly string[];
    stack: readonly string[];
    github: string;
    demo?: string;
    /** 포트폴리오 사이트의 프로젝트 개요 페이지 (문제 해결 글로 이어진다) */
    portfolio: string;
}

/**
 * 프로젝트 3개 (최신순: 복도에서 액자를 만나는 순서대로 배정).
 * 카드 본문(contributions)은 이력서·포트폴리오 사이트(PORTFOLIO_SITE)의 "내가 한 일" 문장(claims)을 줄인 것이다. (사용자 결정 2026-12-11)
 * 줄일 때 수치와 조건(예: "테스트한 PC 1대 기준")은 빼지 않는다.
 * 요약·팀·기간은 사이트와 글자 그대로 같고, 기술 스택은 항목·순서가 같다(표기는 카드의 기존 표기). 링크도 사이트 값이다.
 * (사용자 결정 2026-12-11. 이전에는 요약·스택을 GitHub README 에서 가져왔다)
 * 사이트에 없는 값은 RE:BOOT 의 서비스 링크(demo)뿐이다. 값이 바뀌면 사이트(src/content/site.ts)를 먼저 고친다.
 */
export const WORKS: Record<ProjectKey, WorkInfo> = {
    cavac: {
        name: "CAVAC",
        period: "2026.09 ~ 2026.11",
        team: "FE 4명, BE 1명",
        summary: "중앙백신연구소 전시 부스용 게임 키오스크 앱",
        contributions: [
            "실행 지연을 단계별로 측정해 압축 해제가 전체 지연의 약 97%임을 확인하고, 압축 해제 리소스를 재사용하도록 개선해 재실행 시간 약 81% 단축 (2.64초 → 0.5초, Windows PC 1대 기준)",
            "백신 항원 수정·카드 제품 12칸 편집 규칙을 순수 함수로 분리하고 테스트와 함께 작성 (규칙 테스트 153개)",
            "관리자 화면마다 중복되던 이미지 선택 로직을 공통 훅으로 통합해 축종·제품·백신 화면에서 재사용",
            "팀원 PR 84건 중 62건의 코드 리뷰에 참여하고, 관리자 영역 테스트 186개 작성 및 배포 후 화면 테스트 116개 추가",
            "Figma 라이브러리를 코드 폴더 구조와 같은 4개 섹션으로 재구성하고 색상 변수를 87개에서 68개로 정리",
        ],
        stack: ["React", "TypeScript", "Electron", "Vite", "Tailwind CSS", "Zustand", "zod", "Bun Test", "Biome", "GitHub Actions", "Figma"],
        github: "https://github.com/PRE-K3PA/cavac-kiosk-game",
        portfolio: `${PORTFOLIO_SITE}/portfolio/cavac`,
    },
    reboot: {
        name: "RE:BOOT",
        period: "2026.03 ~ 2026.05",
        team: "FE 6명",
        summary: "관심사에 맞는 모임 및 게시판을 제공하는 커뮤니티형 모임 플랫폼",
        contributions: [
            "ESLint·Prettier·Husky와 이슈·PR 템플릿을 구성하고 Storybook 기반 컴포넌트 개발 환경 구축",
            "모임 상세 페이지의 초기 렌더에 필요한 API 4개를 서버에서 Prefetch하고, 섹션별 ErrorBoundary·Suspense로 참가자·리뷰·관련 모임 API 장애가 페이지 전체로 전파되지 않도록 설계",
            "Sentry 기반 에러 모니터링 환경을 구축하고, 공통 API 요청 계층에서 수집한 5xx 오류를 HMAC 서명 검증을 적용한 Webhook으로 Discord 팀 채널에 실시간 공유",
            "참가자 목록 무한 스크롤(중복 데이터 표시 방지 검증 포함)과 커서 기반 API용 리뷰 섹션 페이지네이션 훅 개발",
        ],
        stack: ["Next.js", "React", "TypeScript", "TanStack Query", "Zustand", "Tailwind CSS", "Sentry", "Jest", "MSW", "Storybook", "React Hook Form", "Zod"],
        github: "https://github.com/Re-bootWorks/Reboot",
        demo: "https://reboot-codeit.vercel.app/",
        portfolio: `${PORTFOLIO_SITE}/portfolio/reboot`,
    },
    nextFrame: {
        name: "NextFrame",
        period: "2025.05 ~ 2025.12",
        team: "FE 2명, BE 2명",
        summary: "좌석 예매 및 결제 서비스",
        contributions: [
            "좌석 병합·구역별 금액 계산·최대 4석 선택 훅 개발, 대기 화면·스케줄 ID 로드 오류 등 QA 이슈 해결",
            "파일마다 흩어진 fetch 호출을 제네릭 + 인증 옵션 + 상태코드→에러 타입 매핑 구조로 통합",
            "GitHub Actions 워크플로우 3개 구축, 빌드된 dist/assets/*.js 에 각 VITE_* 값이 들어 있는지 검사해 환경 변수 미반영으로 배포 후 API 호출이 실패하던 문제를 CI에서 사전 차단",
            "리뷰 API가 실패하면 공연 상세 페이지 전체가 에러 화면으로 바뀌던 문제를, 섹션 내부에서 loading/error/empty 로 분기 렌더하도록 격리해 해결",
        ],
        stack: ["React", "TypeScript", "Vite", "TanStack Query", "Zustand", "Tailwind CSS", "Jest", "MSW", "React Router", "GitHub Actions", "Toss Payments"],
        github: "https://github.com/orgs/next-frame-lab/repositories",
        portfolio: `${PORTFOLIO_SITE}/portfolio/nextframe`,
    },
};
