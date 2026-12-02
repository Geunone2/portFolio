/**
 * 로딩 상태
 */
export interface LoadingState {
    /** 0..100 */
    progress: number;
    isComplete: boolean;
    /** 불러오기 실패 */
    error?: boolean;
    /** 조명이 켜지기 시작할 때 호출한다 (카메라 입장 연출 시작) */
    onEnter: () => void;
}