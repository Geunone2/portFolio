import type {ProjectKey} from "../camera/stops.ts";

/** 이력서·포트폴리오 사이트. 프로젝트별 개요 글은 `${PORTFOLIO_SITE}/portfolio/<프로젝트>` 에 있다. */
const PORTFOLIO_SITE = "https://geunone2.github.io";

/** 프로젝트 카드 하나의 문구. 액자 메시와 시점은 camera/stops.ts 에 있다. */
interface WorkInfo {
    name: string;
    period: string;
    team: string;
    summary: string;
    points: readonly string[];
    stack: readonly string[];
    github: string;
    demo?: string;
    /** 포트폴리오 사이트의 프로젝트 개요 페이지 (문제 해결 글로 이어진다) */
    portfolio: string;
}

/**
 * 프로젝트 3개 (최신순: 복도에서 액자를 만나는 순서대로 배정).
 * 카드 문구는 각 GitHub README / package.json 에 공개된 내용만 사용한다. (기획 확정 2026-11-27)
 * 기간과 팀 구성은 이력서 기준 값이다.
 */
export const WORKS: Record<ProjectKey, WorkInfo> = {
    cavac: {
        name: "CAVAC",
        period: "2026.09 – 2026.11",
        team: "FE 4 · BE 1",
        summary: "중앙백신연구소 전시 부스에서 관람객이 터치로 즐기는 오프라인 키오스크 게임입니다.",
        points: [
            "백신 제조 게임: 기억한 항원 중 필요한 것만 골라 백신을 완성합니다",
            "카드 매치 게임: 제품 사진 카드의 위치를 기억해 짝을 맞춥니다",
            "관리자 화면: 운영 게임, 제한 시간, 소리, 축종, 백신, 카드 제품을 현장에서 변경합니다",
            "한국어와 영어를 지원하고 인터넷 없이 전체화면으로 동작합니다",
        ],
        stack: ["React", "TypeScript", "Electron", "Vite", "Tailwind CSS", "Zustand", "zod", "i18next"],
        github: "https://github.com/PRE-K3PA/cavac-kiosk-game",
        portfolio: `${PORTFOLIO_SITE}/portfolio/cavac`,
    },
    reboot: {
        name: "RE:BOOT",
        period: "2026.03 – 2026.05",
        team: "FE 6",
        summary: "관심사에 맞는 모임을 탐색하고 참여·개설·관리할 수 있는 커뮤니티형 모임 플랫폼입니다.",
        points: [
            "모임 탐색: 지역, 날짜, 카테고리 기반으로 원하는 모임을 찾습니다",
            "모임 참여/관리: 참여와 찜하기, 모임 개설 및 관리를 제공합니다",
            "리뷰: 참여 후 리뷰를 작성하고 조회합니다",
            "커넥트(자유게시판): 게시글과 댓글로 소통하고 알림과 마이페이지로 활동을 관리합니다",
        ],
        stack: ["React", "Next.js", "TypeScript", "Tailwind CSS", "TanStack Query", "Zustand", "React Hook Form", "Zod", "MSW", "Storybook"],
        github: "https://github.com/Re-bootWorks/Reboot",
        demo: "https://reboot-codeit.vercel.app/",
        portfolio: `${PORTFOLIO_SITE}/portfolio/reboot`,
    },
    nextFrame: {
        name: "NextFrame",
        period: "2025.05 – 2025.12",
        team: "FE 2 · BE 2",
        summary: "공연 일정 조회부터 좌석 선택, 결제, QR 티켓 발급까지 끊김 없이 제공하는 공연 좌석 예매 서비스입니다.",
        points: [
            "인증: OAuth 2.0 소셜 로그인을 지원합니다",
            "공연 예매: 공연 검색과 상세 조회, 실시간 좌석 상태를 확인합니다",
            "결제: 결제 검증과 실패 시 좌석 점유 해제를 처리합니다",
            "티켓 관리: 예매 내역 확인, QR 티켓 발급, 리뷰와 평점을 제공합니다",
        ],
        stack: ["React", "TypeScript", "Vite", "Tailwind CSS", "TanStack Query", "Zustand", "Jest", "MSW", "Toss Payments SDK"],
        github: "https://github.com/next-frame-lab/uiux-server",
        portfolio: `${PORTFOLIO_SITE}/portfolio/nextframe`,
    },
};
