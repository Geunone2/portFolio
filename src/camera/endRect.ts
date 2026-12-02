import * as THREE from "three";
import {COMPOSED_STOPS} from "./stopComposition.ts";
import {framePlaneCorners, isStackedLayout, planeScreenRect, type FrameSpec} from "./projectComposition.ts";
import {currentViewport} from "./viewport.ts";

/** 화면 좌표(px)의 사각형 */
export interface ScreenRect {
    left: number;
    top: number;
    width: number;
    height: number;
}

/**
 * 끝(Contact) 정류장에서 액자 안쪽 캔버스가 화면에서 차지하는 사각형(px). Contact 글씨를 이 사각형 안에 쓴다.
 * 카메라가 고정이라 도착한 뒤와 창 크기가 바뀌어 구도를 다시 맞춘 뒤에만 재면 된다.
 * 세로·모바일 화면은 한 줄로 쌓는 배치를 위해 높이가 더 큰 사각형(canvasStacked)을 쓴다.
 */
export function measureEndCanvasRect(camera: THREE.PerspectiveCamera, spec: FrameSpec): ScreenRect | null {
    const viewport = currentViewport();
    const canvas = isStackedLayout(viewport) ? COMPOSED_STOPS.end.canvasStacked : COMPOSED_STOPS.end.canvas;
    if (!canvas) return null;
    return planeScreenRect(camera, framePlaneCorners(spec, canvas.width, canvas.height), viewport);
}

/** 반 픽셀 안쪽의 차이는 같은 사각형으로 본다. (불필요한 다시 그리기를 막는다) */
export function isSameRect(a: ScreenRect | null, b: ScreenRect | null): boolean {
    if (!a || !b) return a === b;
    return Math.abs(a.left - b.left) < 0.5 && Math.abs(a.top - b.top) < 0.5 && Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5;
}
