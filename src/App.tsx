import AboutCard from "./components/ui/AboutCard.tsx";
import Credits from "./components/ui/Credits.tsx";
import HomeHero from "./components/ui/HomeHero.tsx";
import HoverChip from "./components/ui/HoverChip.tsx";
import LoadingScreen from "./components/ui/LoadingScreen.tsx";
import MenuBar from "./components/ui/MenuBar.tsx";
import ProjectCard from "./components/ui/ProjectCard.tsx";
import StopHint from "./components/ui/StopHint.tsx";
import {useSceneSetup} from "./hooks/useSceneSetup.ts";
import {useStacked} from "./hooks/useStacked.ts";
import {useStopInput} from "./hooks/useStopInput.ts";
import {useStops} from "./hooks/useStops.ts";

function App() {
    // 씬 초기화
    const {canvasRef, cameraRef, controlsRef, sceneRef, loadingProgress, isLoadingComplete, hasLoadError} = useSceneSetup();

    // 정류장·프로젝트 상태와 카메라 이동 (입장 포함)
    const {entered, enter, stop, project, placement, settled, cardVisible, rigRef, goTo, selectProject, stepProject, stepStop, leaveProject} = useStops({sceneRef, cameraRef, controlsRef});
    const stacked = useStacked();

    // 휠·키보드·드래그·액자 클릭/호버 입력
    const {hoverKey} = useStopInput({enabled: entered, canvasRef, cameraRef, controlsRef, sceneRef, rigRef, selectProject, stepProject, stepStop, leaveProject});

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
            {entered && (
                <>
                    <MenuBar stop={stop} onGoTo={goTo} />
                    <StopHint stop={stop} settled={settled} />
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
                    <Credits />
                </>
            )}
        </>
    );
}

export default App
