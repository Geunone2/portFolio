import {Component, type ReactNode} from "react";
import SummaryScreen from "./SummaryScreen.tsx";

interface SceneErrorBoundaryProps {
    children: ReactNode;
}

interface SceneErrorBoundaryState {
    failed: boolean;
}

/**
 * 3D 갤러리가 시작하지 못하면(예: 사전 검사는 통과했는데 렌더러 생성이 실패) 빈 화면 대신 3D 없이 보는 요약 화면을 보여준다.
 * 렌더 중·효과(useEffect) 안에서 난 예외를 잡는다. 이벤트 핸들러·비동기 작업·렌더 루프(rAF)의 예외는 잡지 못한다.
 */
export default class SceneErrorBoundary extends Component<SceneErrorBoundaryProps, SceneErrorBoundaryState> {
    state: SceneErrorBoundaryState = {failed: false};

    static getDerivedStateFromError(): SceneErrorBoundaryState {
        return {failed: true};
    }

    componentDidCatch(error: unknown) {
        console.error("3D 갤러리를 시작하지 못했습니다:", error);
    }

    render() {
        return this.state.failed ? <SummaryScreen /> : this.props.children;
    }
}
