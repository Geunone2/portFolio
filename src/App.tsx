import LoadingScreen from "./components/ui/LoadingScreen.tsx";
import {useSceneSetup} from "./hooks/useSceneSetup.ts";
import {useStopInput} from "./hooks/useStopInput.ts";
import {useStops} from "./hooks/useStops.ts";

function App() {
    // 씬 초기화
    const {canvasRef, cameraRef, controlsRef, sceneRef, loadingProgress, isLoadingComplete, hasLoadError} = useSceneSetup();

    // 정류장·프로젝트 상태와 카메라 이동 (입장 포함)
    const {entered, enter, rigRef, selectProject, stepProject, stepStop, leaveProject} = useStops({sceneRef, cameraRef, controlsRef});

    // 휠·키보드·드래그·액자 클릭/호버 입력
    useStopInput({enabled: entered, canvasRef, cameraRef, controlsRef, sceneRef, rigRef, selectProject, stepProject, stepStop, leaveProject});

    return (
        <>
            {!entered && (
                <LoadingScreen
                    progress={loadingProgress}
                    isComplete={isLoadingComplete}
                    error={hasLoadError}
                    onEnter={enter}
                />
            )}
        </>
    );
}

export default App
