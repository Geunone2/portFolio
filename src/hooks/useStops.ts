import {useCallback, useEffect, useRef, useState, type RefObject} from "react";
import * as THREE from "three";
import type {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {createCameraRig, type CameraRig, type CameraRigState} from "../camera/cameraRig.ts";
import {isSameRect, measureEndCanvasRect, type ScreenRect} from "../camera/endRect.ts";
import {isFixedView} from "../camera/stopComposition.ts";
import {PROJECT_ORDER, WAYPOINT_ORDER, viewFor, type ProjectKey, type Waypoint} from "../camera/stops.ts";
import {travelToView} from "../camera/travel.ts";

/** 입장 연출(로딩 화면의 카메라 위치 → 시작 정류장)에 걸리는 시간(초) */
const ENTER_SECONDS = 1.5;

/** 브라우저 기록에 프로젝트 화면을 한 칸 쌓을 때 쓰는 state 키 */
interface ProjectHistoryState {
    stopsProject?: ProjectKey;
}

interface UseStopsParams {
    sceneRef: RefObject<THREE.Scene | null>;
    cameraRef: RefObject<THREE.PerspectiveCamera | null>;
    controlsRef: RefObject<OrbitControls | null>;
}

/** 화면이 읽는 정류장 상태. 카메라 장치(CameraRig)의 이동 시작/도착 알림으로 갱신한다. */
export interface StopsView extends CameraRigState {
    /** 카메라 이동이 끝나 도착한 상태인지 */
    settled: boolean;
    /** 카드를 보여줄지. 프로젝트와 시점이 고정된 정류장(About, 끝)은 도착한 뒤에 보인다. */
    cardVisible: boolean;
}

const INITIAL_VIEW: StopsView = {stop: "start", project: null, placement: null, settled: true, cardVisible: false};

/**
 * 정류장·프로젝트 상태 (화면과 입력에서 분리한 상태 관리)
 *
 * - 입장(enter): 로딩 화면에서 들어가면 시작 정류장으로 카메라가 이동하고, 끝나면 카메라 장치를 만든다.
 * - 이동(goTo / stepStop / selectProject / stepProject / leaveProject): 카메라 장치를 부르고, 프로젝트는 브라우저 기록 한 칸으로 다룬다.
 *   (프로젝트에 들어가면 기록이 한 칸 쌓이고, 브라우저 뒤로가기는 들어왔던 정류장으로 돌아간다. 앞으로가기는 프로젝트로 다시 들어가지 않는다.)
 * - 창 크기가 바뀌면 도착한 구도를 다시 맞춘다.
 * 이동 중에 부른 이동은 카메라 장치가 무시한다.
 */
export function useStops({sceneRef, cameraRef, controlsRef}: UseStopsParams) {
    const [entered, setEntered] = useState(false);
    const [view, setView] = useState<StopsView>(INITIAL_VIEW);
    /** 끝 정류장에서 액자 안쪽 캔버스가 화면에서 차지하는 사각형(Contact 글씨 자리). 끝에 도착해 있을 때만 있다. */
    const [endRect, setEndRect] = useState<ScreenRect | null>(null);
    const rigRef = useRef<CameraRig | null>(null);
    const enteringRef = useRef(false);
    /** 프로젝트를 보는 동안 브라우저 기록에 쌓아 둔 칸이 있는지 */
    const historyEntryRef = useRef(false);

    /** 끝에 도착해 있으면 Contact 글씨 자리를 다시 재고, 아니면 비운다. */
    const measureEnd = useCallback((rig: CameraRig) => {
        const camera = cameraRef.current;
        const spec = rig.composedSpec;
        const next = camera && spec && rig.state.stop === "end" ? measureEndCanvasRect(camera, spec) : null;
        setEndRect((prev) => (isSameRect(prev, next) ? prev : next));
    }, [cameraRef]);

    const enter = useCallback(() => {
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (!camera || !controls || enteringRef.current) return;
        enteringRef.current = true;
        travelToView(camera, controls, viewFor("start"), () => setEntered(true), {duration: ENTER_SECONDS});
    }, [cameraRef, controlsRef]);

    // 카메라 장치는 입장한 뒤에 만든다. (만들 때 시작 정류장에서 바로 둘러볼 수 있게 컨트롤을 켠다)
    useEffect(() => {
        if (!entered) return;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (!scene || !camera || !controls) return;
        const rig = createCameraRig({scene, camera, controls}, {
            onTravelStart: (state) => {
                setView({...state, settled: false, cardVisible: false});
                setEndRect(null);
            },
            onArrive: (state) => {
                setView({...state, settled: true, cardVisible: state.stop === "project" || isFixedView(state.stop)});
                measureEnd(rig);
            },
        });
        rigRef.current = rig;
        return () => {
            rig.dispose();
            rigRef.current = null;
        };
    }, [entered, sceneRef, cameraRef, controlsRef, measureEnd]);

    /** 어떤 경로(카드 버튼, 스크롤, Esc, 메뉴)로 프로젝트를 나가든 브라우저 기록 한 칸을 되돌려 뒤로가기와 맞춘다. */
    const releaseHistoryEntry = useCallback(() => {
        if (!historyEntryRef.current) return;
        historyEntryRef.current = false;
        window.history.back();
    }, []);

    /** 정류장 이동. 프로젝트에서 부르면 들어왔던 정류장을 거쳐 이동한다. */
    const goTo = useCallback((next: Waypoint) => {
        const rig = rigRef.current;
        if (!rig) return;
        const wasProject = rig.state.stop === "project";
        if (rig.goTo(next) && wasProject) releaseHistoryEntry();
    }, [releaseHistoryEntry]);

    /** 프로젝트에서 나간다: 들어오기 직전의 정류장(입구/가운데/길목 끝)으로 돌아간다. */
    const leaveProject = useCallback(() => {
        if (rigRef.current?.leaveProject()) releaseHistoryEntry();
    }, [releaseHistoryEntry]);

    /** 입구/가운데/길목 끝(또는 다른 프로젝트)에서 액자 정면으로 이동한다. */
    const selectProject = useCallback((key: ProjectKey) => {
        const rig = rigRef.current;
        if (!rig) return;
        const wasProject = rig.state.stop === "project";
        if (!rig.goToProject(key)) return;
        // 프로젝트로 들어가면 기록을 한 칸 쌓고(뒤로가기 = 들어왔던 정류장), 프로젝트에서 다른 프로젝트로 가면 같은 칸을 바꾼다.
        const state: ProjectHistoryState = {stopsProject: key};
        if (wasProject) window.history.replaceState(state, "");
        else window.history.pushState(state, "");
        historyEntryRef.current = true;
    }, []);

    /** 프로젝트를 보는 중에 순서대로 이전/다음 프로젝트로 이동한다. 처음과 끝에서는 더 가지 않는다. */
    const stepProject = useCallback((delta: 1 | -1) => {
        const rig = rigRef.current;
        if (!rig || rig.isTraveling) return;
        const {stop, project} = rig.state;
        if (stop !== "project" || !project) return;
        const next = PROJECT_ORDER[PROJECT_ORDER.indexOf(project) + delta];
        if (next) selectProject(next);
    }, [selectProject]);

    /** 정류장 한 칸 이동(+1 다음 / -1 이전). 프로젝트 화면에서는 방향과 관계없이 들어왔던 정류장으로 돌아간다. */
    const stepStop = useCallback((delta: 1 | -1) => {
        const rig = rigRef.current;
        if (!rig) return;
        const {stop} = rig.state;
        if (stop === "project") {
            leaveProject();
            return;
        }
        const index = WAYPOINT_ORDER.indexOf(stop);
        goTo(WAYPOINT_ORDER[Math.min(Math.max(index + delta, 0), WAYPOINT_ORDER.length - 1)]);
    }, [goTo, leaveProject]);

    // 브라우저 뒤로가기: 프로젝트 → 들어왔던 정류장. 이동 중에 눌렀다면 도착을 기다렸다가 처리한다.
    // 앞으로가기는 프로젝트로 다시 들어가지 않는다.
    useEffect(() => {
        if (!entered) return;
        let idleTimer = 0;
        const whenIdle = (action: () => void, tries = 60) => {
            if (!rigRef.current?.isTraveling || tries <= 0) {
                action();
                return;
            }
            idleTimer = window.setTimeout(() => whenIdle(action, tries - 1), 50);
        };
        const onPopState = (event: PopStateEvent) => {
            const rig = rigRef.current;
            if (!rig) return;
            const key = (event.state as ProjectHistoryState | null)?.stopsProject;
            if (key) {
                // 앞으로 가기로 프로젝트 기록 칸에 들어왔다. 화면은 그대로 두고 곧바로 되돌려 기록 위치를 화면과 맞춘다.
                if (rig.state.stop !== "project") window.history.back();
            } else if (rig.state.stop === "project") {
                // 뒤로 가기: 기록 칸은 이미 사라졌으므로 나갈 때 한 번 더 되돌리지 않게 먼저 내려 둔다
                historyEntryRef.current = false;
                window.clearTimeout(idleTimer);
                whenIdle(() => rigRef.current?.leaveProject());
            }
        };
        window.addEventListener("popstate", onPopState);
        return () => {
            window.removeEventListener("popstate", onPopState);
            window.clearTimeout(idleTimer);
        };
    }, [entered]);

    // 창 크기가 바뀌면(카드 폭, 화면 비율이 달라진다) 도착해 있는 구도를 다시 맞추고, 끝이면 Contact 글씨 자리도 다시 잰다.
    useEffect(() => {
        if (!entered) return;
        let frame = 0;
        const onResize = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const rig = rigRef.current;
                if (rig?.recompose()) measureEnd(rig);
            });
        };
        window.addEventListener("resize", onResize);
        return () => {
            window.removeEventListener("resize", onResize);
            cancelAnimationFrame(frame);
        };
    }, [entered, measureEnd]);

    return {entered, enter, ...view, endRect, rigRef, goTo, leaveProject, selectProject, stepProject, stepStop};
}
