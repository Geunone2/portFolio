import {useState} from "react";
import AboutCard from "./components/ui/AboutCard.tsx";
import ContactFrame from "./components/ui/ContactFrame.tsx";
import ContextLostNotice from "./components/ui/ContextLostNotice.tsx";
import Credits from "./components/ui/Credits.tsx";
import HomeHero from "./components/ui/HomeHero.tsx";
import HoverChip from "./components/ui/HoverChip.tsx";
import LoadingScreen from "./components/ui/LoadingScreen.tsx";
import MenuBar from "./components/ui/MenuBar.tsx";
import ProjectCard from "./components/ui/ProjectCard.tsx";
import SceneErrorBoundary from "./components/ui/SceneErrorBoundary.tsx";
import StopHint from "./components/ui/StopHint.tsx";
import SummaryScreen from "./components/ui/SummaryScreen.tsx";
import {useSceneSetup} from "./hooks/useSceneSetup.ts";
import {useStacked} from "./hooks/useStacked.ts";
import {useStopInput} from "./hooks/useStopInput.ts";
import {useStops} from "./hooks/useStops.ts";
import {isWebGLAvailable} from "./utils/webgl.ts";

/** 3D 갤러리: 씬 초기화, 입력, 정류장 이동과 화면 UI */
function Gallery() {
    // 씬 초기화
    const {canvasRef, cameraRef, controlsRef, sceneRef, loadingProgress, isLoadingComplete, hasLoadError, isContextLost} = useSceneSetup();

    // 정류장·프로젝트 상태와 카메라 이동 (입장 포함)
    const {entered, enter, stop, project, placement, settled, cardVisible, endRect, rigRef, goTo, selectProject, stepProject, stepStop, leaveProject} = useStops({sceneRef, cameraRef, controlsRef});
    const stacked = useStacked();

    // 휠·키보드·드래그·액자 클릭/호버 입력
    const {hoverKey} = useStopInput({enabled: entered, canvasRef, cameraRef, controlsRef, sceneRef, rigRef, selectProject, stepProject, stepStop, leaveProject});

    return (
        <>
            {isContextLost && <ContextLostNotice />}
            {!entered && (
                <LoadingScreen
                    progress={loadingProgress}
                    isComplete={isLoadingComplete}
                    error={hasLoadError}
                    onEnter={enter}
                />
            )}
            {entered && (
                <>
                    <MenuBar stop={stop} stacked={stacked} onGoTo={goTo} />
                    <StopHint stop={stop} stacked={stacked} settled={settled} />
                    <HoverChip projectKey={hoverKey} />
                    <HomeHero stop={stop} settled={settled} stacked={stacked} onGoTo={goTo} />
                    {stop === "about" && <AboutCard stacked={stacked} visible={cardVisible} />}
                    {project && placement && (
                        <ProjectCard
                            projectKey={project}
                            side={placement.side}
                            stacked={stacked}
                            visible={cardVisible}
                            onStep={stepProject}
                            onLeave={leaveProject}
                        />
                    )}
                    {stop === "end" && endRect && <ContactFrame rect={endRect} stacked={stacked} visible={cardVisible} />}
                    <Credits />
                </>
            )}
        </>
    );
}

/** 3D(WebGL)를 쓸 수 있으면 갤러리를, 아니면(또는 갤러리가 시작하지 못하면) 3D 없이 보는 요약 화면을 보여준다. */
function App() {
    const [webglAvailable] = useState(isWebGLAvailable);
    return webglAvailable ? (
        <SceneErrorBoundary>
            <Gallery />
        </SceneErrorBoundary>
    ) : (
        <SummaryScreen />
    );
}

export default App
