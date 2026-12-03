import * as THREE from "three";
import type {OrbitControls} from "three/addons/controls/OrbitControls.js";
import type {FrameSpec} from "./projectComposition.ts";
import {composeProjectView, isStackedLayout} from "./projectComposition.ts";
import {
    composeStopView,
    composedSpecOf,
    frameBoxOf,
    isComposedStop,
    isFixedView,
    placementFor,
    SIDE_CARD_DEFAULT,
    viewportWithCard,
    type ComposedStop,
    type Placement,
    type SideCardSize,
} from "./stopComposition.ts";
import {
    BASE_FOV,
    CORRIDOR_AXIS_Z,
    PROJECT_CLICK_STOPS,
    WAYPOINT_X,
    viewFor,
    type CameraView,
    type ProjectKey,
    type Stop,
    type Waypoint,
} from "./stops.ts";
import {setLookAround, travelToView} from "./travel.ts";
import {currentViewport} from "./viewport.ts";

/**
 * 카메라 장치: 정류장 이동 API
 *
 * 입력(휠·키보드·클릭)과 화면 상태(카드 표시 등)는 모르고, 카메라를 어디로 어떻게 옮길지만 맡는다.
 * - goTo(정류장): 정류장으로 이동한다. 프로젝트에서 호출하면 들어왔던 정류장으로 돌아간다.
 * - goToProject(프로젝트): 입구/가운데/길목 끝(또는 다른 프로젝트)에서 액자 정면으로 이동한다.
 * - leaveProject(): 프로젝트에서 나간다. recompose(): 창 크기가 바뀌었을 때 도착 구도를 다시 맞춘다.
 * 이동 중에 부른 이동은 무시하고(false 를 돌려준다), 시작과 도착은 events 로 알린다.
 */

interface CameraRigDeps {
    scene: THREE.Object3D;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
}

/** 이동 시작/도착 때 알리는 정보. placement 는 프로젝트를 보는 동안에만 있다. */
export interface CameraRigState {
    stop: Stop;
    project: ProjectKey | null;
    placement: Placement | null;
}

interface CameraRigEvents {
    onTravelStart?: (state: CameraRigState, from: Stop) => void;
    onArrive?: (state: CameraRigState) => void;
}

export interface CameraRig {
    readonly state: CameraRigState;
    readonly isTraveling: boolean;
    /** About/끝에서 구도 계산에 쓴 액자 (끝 액자 안 글씨 위치 계산용). 메시를 못 찾았거나 해당 정류장이 아니면 null */
    readonly composedSpec: FrameSpec | null;
    goTo(next: Waypoint): boolean;
    goToProject(key: ProjectKey): boolean;
    leaveProject(): boolean;
    /** 도착해 있을 때 창 크기에 맞춰 구도를 다시 계산해 카메라에 적용한다. 적용했으면 true */
    recompose(): boolean;
    /** 둘러보기 설정과 시야각을 원래대로 되돌리고 진행 중인 이동을 멈춘다. */
    dispose(): void;
}

export function createCameraRig({scene, camera, controls}: CameraRigDeps, events: CameraRigEvents = {}): CameraRig {
    let stop: Stop = "start";
    let project: ProjectKey | null = null;
    let placement: Placement | null = null;
    let traveling = false;
    /** 프로젝트에 들어오기 직전의 정류장. 프로젝트에서 나갈 때 여기로 돌아간다. (프로젝트 간 이동 중에도 유지) */
    let originStop: Waypoint = "hub";
    /** 선택한 액자의 중심/바운딩 박스. 창 크기가 바뀌면 이 값으로 도착 구도를 다시 계산한다. */
    let frameCenter: THREE.Vector3 | null = null;
    let frameBox: THREE.Box3 | null = null;
    let composedSpec: FrameSpec | null = null;
    let tween: gsap.core.Tween | null = null;
    const sideCard: SideCardSize = SIDE_CARD_DEFAULT;

    const snapshot = (): CameraRigState => ({stop, project, placement});

    // 시작 정류장에서도 바로 둘러볼 수 있게 한다. (입장 연출이 컨트롤을 꺼 둔 채로 끝나므로 여기서 켠다)
    controls.enabled = true;
    setLookAround(controls, true, camera);
    controls.update();

    function goTo(next: Waypoint): boolean {
        if (traveling || next === stop) return false;
        const current = stop;

        // 도착 시선: 프로젝트에서 나오면 들어왔던 정류장(입구/가운데/길목 끝)으로 돌아가 방금 본 액자 쪽을 바라본다.
        // 그 밖의 이동은 진행 방향을 보며 도착한다: 앞으로(시작 → 끝, -x) 갈 때는 안쪽 -x, 뒤로(끝 → 시작, +x) 갈 때는 입구 쪽 +x.
        // (시작/끝은 정해진 시선) 뒤로 갈 때는 끝에서 돌아서 입구 쪽을 보며 앞으로 걷는다. (뒷걸음질 아님)
        // 세로·모바일 화면의 가운데(hub)는 어디서 오든 길목 끝(-x)을 보며 도착한다. (Works 가 이 화면에서는 가운데로 가고,
        // 사용자가 길목 끝을 바라보길 원했다. 2026-12-03) 뒤로 올 때는 돌아서 걸어온 뒤 도착해서 다시 길목 끝으로 돌아선다.
        let facing: THREE.Vector3 | undefined;
        if (current === "project" && frameCenter && next !== "start" && next !== "end" && next !== "about") {
            facing = new THREE.Vector3(frameCenter.x - WAYPOINT_X[next], 0, frameCenter.z - CORRIDOR_AXIS_Z).normalize();
        } else if (next === "hub" && isStackedLayout(currentViewport())) {
            facing = new THREE.Vector3(-1, 0, 0);
        } else if (!isComposedStop(next) && viewFor(next).position.x > camera.position.x) {
            facing = new THREE.Vector3(1, 0, 0);
        }

        // About/끝은 화면 크기와 카드 위치에 맞춰 도착 시점을 계산한다. (액자를 카드가 비운 영역에 앉힌다)
        let view: CameraView;
        if (isComposedStop(next)) {
            composedSpec = composedSpecOf(scene, next);
            view = composedSpec ? composeStopView(next, composedSpec, currentViewport(), next === "about" ? sideCard : undefined) : viewFor(next);
        } else {
            composedSpec = null;
            view = viewFor(next, facing);
        }

        if (current !== "project") setLookAround(controls, false);
        stop = next;
        project = null;
        placement = null;
        frameCenter = null;
        frameBox = null;
        traveling = true;
        events.onTravelStart?.(snapshot(), current);

        // 이동하면서 시선도 서서히 목적지 방향으로 돌아간다. (travelToView 가 컨트롤 비활성화/재활성화를 맡는다)
        tween = travelToView(camera, controls, view, () => {
            tween = null;
            traveling = false;
            // 시점이 고정된 정류장(About, 끝)은 둘러보기를 켜지 않고, 그 밖에는 어디서든 360° 둘러본다.
            if (!isFixedView(next)) setLookAround(controls, true, camera);
            controls.update();
            events.onArrive?.(snapshot());
        }, {stopMotion: current !== "project", forceTurnAround: current === "end"}); // 프로젝트에서 나가는 이동은 프로젝트 이동 속도
        return true;
    }

    function goToProject(key: ProjectKey): boolean {
        if (traveling) return false;
        const current = stop;
        if (current !== "project" && !PROJECT_CLICK_STOPS.includes(current)) return false;
        if (current === "project" && project === key) return false;

        if (current !== "project") originStop = current as Waypoint;

        const box = frameBoxOf(scene, key);
        const center = box.getCenter(new THREE.Vector3());
        const nextPlacement = placementFor(center.z);
        // 도착 시점은 화면 크기와 카드 위치에 맞춰 계산한다. (액자를 카드가 비운 영역 중앙에 앉힌다)
        const view = composeProjectView(box, nextPlacement.side, viewportWithCard(currentViewport(), sideCard), CORRIDOR_AXIS_Z);

        frameCenter = center;
        frameBox = box;
        composedSpec = null;
        project = key;
        placement = nextPlacement;
        if (current !== "project") setLookAround(controls, false);
        stop = "project";
        traveling = true;
        events.onTravelStart?.(snapshot(), current);

        // 진행 방향으로 시선을 맞춘 뒤 통로를 걸으며 서서히 액자 쪽으로 시선을 돌린다. 시점은 도착해서 고정된다.
        tween = travelToView(camera, controls, view, () => {
            tween = null;
            traveling = false;
            events.onArrive?.(snapshot());
        }, {alignToWalk: true});
        return true;
    }

    function leaveProject(): boolean {
        return stop === "project" ? goTo(originStop) : false;
    }

    function recompose(): boolean {
        if (traveling) return false;
        const viewport = currentViewport();
        let view: CameraView | null = null;
        if (stop === "project" && frameBox && placement) {
            view = composeProjectView(frameBox, placement.side, viewportWithCard(viewport, sideCard), CORRIDOR_AXIS_Z);
        } else if (isComposedStop(stop) && composedSpec) {
            view = composeStopView(stop as ComposedStop, composedSpec, viewport, stop === "about" ? sideCard : undefined);
        }
        if (!view) return false;
        camera.fov = view.fov ?? BASE_FOV;
        camera.updateProjectionMatrix();
        camera.position.copy(view.position);
        controls.target.copy(view.lookAt);
        camera.lookAt(view.lookAt);
        controls.update();
        return true;
    }

    function dispose() {
        tween?.kill();
        tween = null;
        traveling = false;
        controls.enabled = true;
        setLookAround(controls, false);
        if (camera.fov !== BASE_FOV) {
            camera.fov = BASE_FOV;
            camera.updateProjectionMatrix();
        }
    }

    return {
        get state() {
            return snapshot();
        },
        get isTraveling() {
            return traveling;
        },
        get composedSpec() {
            return composedSpec;
        },
        goTo,
        goToProject,
        leaveProject,
        recompose,
        dispose,
    };
}

