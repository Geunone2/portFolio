import * as THREE from "three";
import {
    composeCenteredView,
    composeFrameView,
    frameSpecFromMesh,
    isStackedLayout,
    type CardSide,
    type CenteredShare,
    type ComposedView,
    type DistanceRange,
    type FrameSpec,
    type Viewport,
} from "./projectComposition.ts";
import {CORRIDOR_AXIS_Z, END_POSITION, HUB_Y, PROJECT_FRAMES, START_POSITION, type ProjectKey, type Stop} from "./stops.ts";

/**
 * 화면 크기에 맞춰 도착 시점을 계산하는 정류장(About, 끝)과 프로젝트 액자의 구도 설정
 *
 * - about: 입구 홀 테이블 끝의 작은 Me 액자(0.3m). 액자가 작아 통로 벽 액자보다 가까이 선다. 입구 홀은 넓어서 통로 폭 제한이 없다.
 * - end(Contact): 끝 벽의 금색 액자(1.17×0.65m). 화면 가운데에 크게 앉히고 액자 안쪽 캔버스에 내용을 쓴다. 끝 홀은 폭 6m 이상으로 넓다.
 * - 프로젝트: 통로 벽 액자를 카드가 비운 영역 중앙에 앉힌다. (projectComposition.composeProjectView)
 */

export type ComposedStop = "about" | "end";

/** 액자가 있는 벽과 카드가 서는 쪽 */
export interface Placement {
    wall: CardSide;
    side: CardSide;
}

interface ComposedConfig {
    /** 액자 메시 이름 */
    meshes: string[];
    /** 카드가 서는 쪽. 액자는 반대편에 놓인다. */
    side: CardSide;
    range: DistanceRange;
    /** 액자의 앞면 방향을 정할 때 "보는 사람" 위치 */
    viewer: () => THREE.Vector3;
    /**
     * 카드 없이 액자를 화면 가운데에 앉히고 액자 안쪽 캔버스(canvas, m)에 내용을 쓴다.
     * 가로 화면은 액자 전체를 centered 비율로 앉힌다.
     * 세로·모바일 화면(centeredStacked)은 액자 폭이 화면보다 넓어지더라도 캔버스가 화면 폭을 거의 다 쓰도록 앉히고, 내용은 한 줄로 쌓은 작은 배치로 쓴다.
     */
    centered?: CenteredShare;
    centeredStacked?: CenteredShare;
    canvas?: {width: number; height: number};
    /**
     * 세로·모바일 화면에서 글씨를 쓰는 사각형. 폭은 canvas 와 같고 높이만 크다. 빈 액자 안쪽 면(테두리 안, 약 1.07×0.555m)이 오목한 캔버스(0.418m)보다 높아서
     * 한 줄로 쌓는 배치가 쓸 세로 공간이 더 필요하기 때문이다.
     */
    canvasStacked?: {width: number; height: number};
}

export const COMPOSED_STOPS: Readonly<Record<ComposedStop, ComposedConfig>> = {
    about: {
        meshes: ["Me", "Object004_holly_manual_bake_0"],
        side: "right",
        range: {min: 0.6, max: 1.4, maxStacked: 1.6},
        viewer: START_POSITION,
    },
    end: {
        meshes: ["end_frame_end_frame_manual_bake_0"],
        side: "right",
        range: {min: 0.6, max: 2.2, maxStacked: 3.2},
        viewer: END_POSITION,
        // 액자 바깥 1.169×0.651m 중 안쪽 캔버스(오목한 면)는 0.887×0.418m (scene.gltf 정점 실측). 화면의 메뉴 아래 영역 폭 86%·높이 80% 안에 앉힌다.
        centered: {width: 0.86, height: 0.8},
        centeredStacked: {width: 1, height: 0.5, edgeRem: 1},
        canvas: {width: 0.887, height: 0.418},
        canvasStacked: {width: 0.887, height: 0.5},
    },
};

export const isComposedStop = (stop: Stop): stop is ComposedStop => stop === "about" || stop === "end";

/** 둘러보기 없이 시점이 고정되는 정류장(프로젝트 제외): About, 끝(액자 안에 글씨를 맞추므로 카메라를 고정한다) */
export const isFixedView = (stop: Stop) => isComposedStop(stop);

/**
 * 옆 카드(About, 프로젝트)의 크기와 위치. 두 카드가 같은 값을 쓴다.
 * 폭 30rem, 가장자리 여백 6rem(125% 배율에서 폭 600px). edgeRem 은 카드가 서는 쪽 화면 가장자리와 카드 사이다.
 */
export interface SideCardSize {
    rem: number;
    edgeRem: number;
}
export const SIDE_CARD_DEFAULT: SideCardSize = {rem: 30, edgeRem: 6};
/** 카드 반대쪽 화면 가장자리에 남겨 두는 최소 여백(rem) */
export const CARD_SIDE_MARGIN_REM = 2;

/** 구도 계산용: 카드 폭은 화면 폭(반대쪽 여백 확보)을 넘지 않는다. CSS 의 min(폭, 100vw - 여백)과 같은 값이다. */
export function viewportWithCard(viewport: Viewport, card: SideCardSize = SIDE_CARD_DEFAULT): Viewport {
    const rem = viewport.rem ?? 16;
    const cardRem = Math.min(card.rem, viewport.width / rem - card.edgeRem - CARD_SIDE_MARGIN_REM);
    return {...viewport, cardRem, cardEdgeRem: card.edgeRem};
}

/** 구도 계산: centered 정류장은 액자(세로 화면은 액자 안 캔버스)를 가운데에, 그 밖에는 카드가 비운 영역에 앉힌다 */
export function composeStopView(stop: ComposedStop, spec: FrameSpec, viewport: Viewport, card?: SideCardSize): ComposedView {
    const config = COMPOSED_STOPS[stop];
    if (config.centered) {
        if (!isStackedLayout(viewport)) return composeCenteredView(spec, viewport, config.range, config.centered);
        if (config.centeredStacked && config.canvasStacked) return composeCenteredView(spec, viewport, config.range, config.centeredStacked, config.canvasStacked);
    }
    return composeFrameView(spec, config.side, card ? viewportWithCard(viewport, card) : viewport, config.range);
}

/** 구도를 계산하는 액자의 중심/크기/방향. 메시를 못 찾으면 null (고정 시점으로 대신한다) */
export function composedSpecOf(scene: THREE.Object3D, stop: ComposedStop): FrameSpec | null {
    const config = COMPOSED_STOPS[stop];
    const mesh = config.meshes
        .map((meshName) => scene.getObjectByName(meshName))
        .find((object): object is THREE.Mesh => object instanceof THREE.Mesh);
    return mesh ? frameSpecFromMesh(mesh, config.viewer()) : null;
}

/** 프로젝트 액자의 월드 바운딩 박스. 메시를 못 찾으면 근사 벽 위치를 쓴다. */
export function frameBoxOf(scene: THREE.Object3D, key: ProjectKey): THREE.Box3 {
    const project = PROJECT_FRAMES[key];
    const mesh = project.frameMeshes
        .map((meshName) => scene.getObjectByName(meshName))
        .find((object): object is THREE.Object3D => object !== undefined);
    if (mesh) return new THREE.Box3().setFromObject(mesh);
    const {position, lookAt} = project.fallbackView;
    const center = new THREE.Vector3(position.x, HUB_Y, lookAt.z > position.z ? 0.8 : -1.0);
    return new THREE.Box3().setFromCenterAndSize(center, new THREE.Vector3(0.65, 0.65, 0.05));
}

/**
 * 카드 위치 규칙: 액자가 있는 벽의 반대편에 카드를 둔다.
 * 진행 방향(-x) 기준으로 +z 벽이 왼쪽 벽, -z 벽이 오른쪽 벽이다.
 */
export function placementFor(frameZ: number): Placement {
    return frameZ > CORRIDOR_AXIS_Z ? {wall: "left", side: "right"} : {wall: "right", side: "left"};
}
