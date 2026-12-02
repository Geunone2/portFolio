import * as THREE from "three";

/**
 * 정류장 정의 (카메라 이동 모델)
 *
 * 시작(start) → About(about) → 입구(entrance) → 가운데(hub) → 길목 끝(corridorEnd) → 끝(end)
 * 입구/가운데/길목 끝에서 액자를 고르면 project(액자 정면 시점)로 들어간다.
 *
 * - 메뉴 대응: Home=시작, About=Me 액자(about), Works=입구·가운데·길목 끝, Contact=끝.
 * - start: 현관문 안쪽의 첫 시점. entrance: 현관 홀에서 통로 입구를 정면으로 바라보는 지점(통로에 들어가기 전).
 * - about: 입구 홀 테이블 끝에 놓인 작은 Me 액자를 정면으로 보는 시점. 화면 크기와 카드 위치에 맞춰 위치를 계산한다. (stopComposition.ts)
 * - hub: 통로 중앙에 서서 좌우 360° 로 둘러본다. 액자를 클릭하면 해당 프로젝트의 정면으로 이동한다.
 * - corridorEnd: 통로 끝(x≈-5.0)을 지난 끝 홀 입구에서 안쪽(-x)을 바라보는 시점.
 * - end: 끝 벽의 금색 액자(Contact)를 정면으로 크게 보는 시점. 화면 크기에 맞춰 위치를 계산한다. (stopComposition.ts)
 * - project: 액자 정면 시점. 걸으면서 시선이 서서히 액자 쪽으로 돌아가고, 도착하면 시점이 고정된다.
 *
 * 공간 구조(GLTF 실측): 현관 홀 x 8.2~16.5 / 통로 x -5.0~8.5, 폭 z -1.0~0.8 / 끝 홀 x -12.7~-4.7. 액자 3개는 통로 입구 쪽(x 5.4~7.8)에 있다.
 * 복도는 입구(+x)에서 안쪽(-x)으로 진행한다.
 */

export type ProjectKey = "cavac" | "reboot" | "nextFrame";
/** 직접 이동할 수 있는 정류장 */
export type Waypoint = "start" | "about" | "entrance" | "hub" | "corridorEnd" | "end";
/** 현재 위치. project 는 액자를 골라 들어간 정면 시점 */
export type Stop = Waypoint | "project";

export interface CameraView {
    position: THREE.Vector3;
    lookAt: THREE.Vector3;
    /** 이 시점의 세로 시야각(도). 없으면 평소 시야각(BASE_FOV)으로 돌아간다. */
    fov?: number;
}

/** 휠/키보드 이동 순서. 메뉴 순서(Home · About · Works · Contact)와 같다. */
export const WAYPOINT_ORDER: readonly Waypoint[] = ["start", "about", "entrance", "hub", "corridorEnd", "end"];

/** 액자를 골라 프로젝트로 들어갈 수 있는 정류장 */
export const PROJECT_CLICK_STOPS: readonly Stop[] = ["entrance", "hub", "corridorEnd"];

/** 통로 중앙 축(z)과 가운데(hub) 카메라 높이 */
export const CORRIDOR_AXIS_Z = -0.15;
export const HUB_Y = 1.55;
/** 가운데 위치(x) */
const HUB_X = 3.5;
/** 입구 위치(x): 통로 입구(x≈8.5)에서 약 2m 앞 */
const ENTRANCE_X = 10.5;
/** 길목 끝 위치(x): 통로 끝(x≈-5.0)을 약 1.5m 지난 끝 홀 입구 */
const CORRIDOR_END_X = -6.5;
/** 입구/길목 끝 시점의 높이와, 통로 축을 따라 안쪽(-x)을 바라보는 시선 거리 */
const AXIS_VIEW_Y = 1.5;
const AXIS_VIEW_GAZE = 10;
/** 제자리 회전을 위해 OrbitControls 타깃을 카메라 바로 앞에 두는 거리 */
export const LOOK_DISTANCE = 0.05;
/** 평소 카메라 세로 시야각(도). src/utils/sceneSetup.ts 의 PerspectiveCamera 와 같은 값이다. */
export const BASE_FOV = 50;

/** 위치(x)가 정해진 정류장 */
interface WaypointX {
    entrance: number;
    hub: number;
    corridorEnd: number;
}

export const WAYPOINT_X: Readonly<WaypointX> = {entrance: ENTRANCE_X, hub: HUB_X, corridorEnd: CORRIDOR_END_X};

/** 시작: 현관문 안쪽의 첫 시점 */
const START_VIEW = {
    position: [15.64786172585633, 1.1405550416992727, -1.3494664014220525],
    lookAt: [0.9645753668977224, 0.016616225929891305, 3.151110593929052],
} as const;
/** About 액자 메시를 못 찾았을 때 쓰는 고정 시점 */
const ABOUT_FALLBACK_VIEW = {
    position: [11.489084044300006, 1.2282506993831697, 0.016474571060953735],
    lookAt: [5.854919050906442, -0.31727391827163903, 9.487720450166938],
} as const;
/** 끝(Contact) 액자 메시를 못 찾았을 때 쓰는 고정 시점. 구도 계산에서 "보는 사람" 위치로도 쓴다. */
const END_VIEW = {
    position: [-11.612719343140466, 1.5291087271404913, 0.1961828181404534],
    lookAt: [-19.553815088399745, 1.4001713134199403, 0.29087099825888435],
} as const;

type Triple = readonly [number, number, number];
const toVector = ([x, y, z]: Triple) => new THREE.Vector3(x, y, z);
const toView = (view: {position: Triple; lookAt: Triple}): CameraView => ({position: toVector(view.position), lookAt: toVector(view.lookAt)});

/** 구도 계산에서 액자 앞면 방향을 정할 때 "보는 사람" 위치로 쓰는 시점 (About: 시작, 끝: 끝 시점) */
export const START_POSITION = (): THREE.Vector3 => toVector(START_VIEW.position);
export const END_POSITION = (): THREE.Vector3 => toVector(END_VIEW.position);

/**
 * 정류장별 카메라 시점. facing 은 수평 시선 방향이고, 없으면 통로 축을 따라 안쪽(-x)을 바라본다.
 * (프로젝트에서 돌아올 때는 방금 본 액자 쪽을 바라본다)
 * about/end 는 화면 크기에 맞춰 구도를 계산해 쓰는 정류장이라, 여기서는 메시를 못 찾았을 때의 고정 시점을 돌려준다.
 */
export function viewFor(waypoint: Waypoint, facing?: THREE.Vector3): CameraView {
    if (waypoint === "start") return toView(START_VIEW);
    if (waypoint === "end") return toView(END_VIEW);
    if (waypoint === "about") return toView(ABOUT_FALLBACK_VIEW);
    const gaze = facing ?? new THREE.Vector3(-1, 0, 0);
    if (waypoint === "hub") {
        const position = new THREE.Vector3(WAYPOINT_X.hub, HUB_Y, CORRIDOR_AXIS_Z);
        return {position, lookAt: position.clone().addScaledVector(gaze, LOOK_DISTANCE)};
    }
    const position = new THREE.Vector3(WAYPOINT_X[waypoint], AXIS_VIEW_Y, CORRIDOR_AXIS_Z);
    return {position, lookAt: position.clone().addScaledVector(gaze, AXIS_VIEW_GAZE)};
}

/**
 * 프로젝트 3개의 액자. 순서는 가운데에서 입구 쪽 액자부터 안쪽으로 CAVAC → RE:BOOT → NextFrame 이다.
 * (프로젝트 내용 문구는 UI 데이터(#37)가 같은 key 로 갖는다)
 */
export const PROJECT_ORDER: readonly ProjectKey[] = ["cavac", "reboot", "nextFrame"];

interface ProjectFrame {
    /** 액자 메시 이름 */
    frameMeshes: string[];
    /** 액자 메시를 못 찾았을 때 쓰는 근사 정면 시점 */
    fallbackView: CameraView;
}

export const PROJECT_FRAMES: Readonly<Record<ProjectKey, ProjectFrame>> = {
    cavac: {
        frameMeshes: ["Object005_squirrel_manual_bake_0"],
        fallbackView: {position: new THREE.Vector3(7.115, 1.5, -0.583), lookAt: new THREE.Vector3(7.126, 1.5, 1.439)},
    },
    // 오른쪽 벽(들어가며 -x 를 볼 때) 첫 번째 액자 자리(x 8.15, 예전 장식 액자 simon)
    reboot: {
        frameMeshes: ["SIMON_AND_JAKE_simon_manual_bake_0"],
        fallbackView: {position: new THREE.Vector3(8.15, 1.55, 0.43), lookAt: new THREE.Vector3(8.15, 1.55, -1.57)},
    },
    nextFrame: {
        frameMeshes: ["Loveknot_and_tess_Loveknot_Manual_Bake_0"],
        fallbackView: {position: new THREE.Vector3(4.82, 1.52, -0.34), lookAt: new THREE.Vector3(4.82, 1.52, 1.66)},
    },
};

/** 액자 메시 이름으로 프로젝트를 찾는다. (클릭/호버로 액자를 고를 때) */
export const PROJECT_BY_MESH: ReadonlyMap<string, ProjectKey> = new Map(
    PROJECT_ORDER.flatMap((key) => PROJECT_FRAMES[key].frameMeshes.map((meshName) => [meshName, key] as const)),
);
