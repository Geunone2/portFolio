import * as THREE from "three";

/**
 * 프로젝트·About·끝(Contact) 도착 구도
 *
 * 액자를 "카드가 덮지 않는 빈 영역"에 앉히는 카메라 위치를 화면 크기에 맞춰 계산한다.
 * 가로로는 카드 반대편 가장자리에 확실히 치우치게 두고(좌/우가 분명히 구분되도록), 세로로는 빈 영역 중앙에 둔다.
 * 시선은 항상 액자가 있는 벽에 수직이라 액자가 찌그러지지 않고, 카메라만 옆/위아래로 비킨다.
 * (카메라를 고정 좌표로 두면 화면 비율이 바뀔 때 액자가 가장자리에서 잘리거나 카드에 가려진다.)
 */

export type CardSide = "left" | "right";

export interface ComposedView {
    position: THREE.Vector3;
    lookAt: THREE.Vector3;
    /** 이 시점에서 쓰는 카메라 세로 시야각(도) */
    fov: number;
}

export interface Viewport {
    width: number;
    height: number;
    /**
     * 루트 글꼴 크기(px). 카드 폭/여백이 rem 이라 화면 배율(uiScale)에 따라 px 값이 달라진다. 없으면 16.
     * (카드 CSS 와 구도 계산이 같은 크기를 보게 하려는 값이다)
     */
    rem?: number;
    /** 옆 카드 폭(rem)을 기본값(데스크톱 30, 태블릿 26) 대신 이 값으로 계산한다. 카드 폭을 따로 조절하는 카드(About, 프로젝트)용. */
    cardRem?: number;
    /** 카드가 서는 쪽 화면 가장자리와 카드 사이(rem)를 기본값(2) 대신 이 값으로 계산한다. */
    cardEdgeRem?: number;
}

/** 화면에서 카드가 비워 둔 영역(px) */
export interface FreeArea {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

/** 아래 크기들은 rem 이다. px 로 바꿀 때는 viewport.rem(없으면 16)을 곱한다. */
/** 상단 메뉴 막대가 가리는 높이 (3.5rem = 16px 기준 56px) */
const NAV_BAR_REM = 3.5;
/** 화면 가장자리와 카드 사이(right-8 / left-8 = 2rem) */
const CARD_EDGE_REM = 2;
/** 카드와 액자 사이 최소 여백 */
const CARD_GAP_REM = 2;
/** 카드 폭: 데스크톱 w-[30rem], 태블릿 w-[26rem] */
const CARD_WIDTH_DESKTOP_REM = 30;
const CARD_WIDTH_TABLET_REM = 26;
/** 시트 레이아웃의 좌우 여백과 액자-시트 간격 */
const SHEET_SIDE_REM = 1;
const SHEET_GAP_REM = 0.75;
const remOf = (viewport: Viewport) => viewport.rem ?? 16;
/** tailwind.config.ts 의 breakpoint 와 같은 기준 */
const MOBILE_MAX_WIDTH = 767;
const DESKTOP_MIN_WIDTH = 1280;
/**
 * 카드를 화면 아래 시트로 깐다: 모바일(≤767px)이거나 세로 화면(높이 ≥ 너비). 카드 레이아웃(CSS)과 같은 조건이어야 한다.
 * 가로가 좁은 화면에서는 옆 카드가 화면 절반 이상을 차지해 액자가 가려지기 때문이다.
 */
export const STACKED_MEDIA_QUERY = `(max-width: ${MOBILE_MAX_WIDTH}px), (orientation: portrait)`;
export function isStackedLayout({width, height}: Viewport): boolean {
    return width <= MOBILE_MAX_WIDTH || height >= width;
}
/** 하단 시트의 최대 높이(50vh)와 액자까지의 여백. 카드 CSS 의 max-h 와 같은 값이어야 한다. */
export const SHEET_MAX_HEIGHT_VH = 50;
const SHEET_RATIO = SHEET_MAX_HEIGHT_VH / 100;
/** 빈 영역 안에서 액자가 차지할 최대 비율(폭 / 높이) */
const FRAME_WIDTH_SHARE = 0.4;
const FRAME_HEIGHT_SHARE = 0.8;
/** 옆 카드 레이아웃에서 액자 폭이 화면 폭에서 차지할 최대 비율. 큰 화면에서 액자가 지나치게 커지는 것을 막는다. */
const FRAME_MAX_VIEWPORT_SHARE = 0.25;
/**
 * 옆 카드 레이아웃에서 액자 중심의 가로 위치: 카드 반대편 가장자리에서 화면 폭의 이 비율 지점.
 * 빈 영역 한가운데에 두면 화면이 넓을수록 액자가 화면 중앙선에 가까워져 좌/우 구분이 흐려진다.
 */
const FRAME_SIDE_ANCHOR = 0.25;
/** 액자와 화면(빈 영역) 가장자리 사이 최소 여백 */
const FRAME_EDGE_MARGIN_REM = 1;
/**
 * 프로젝트를 보는 동안의 카메라 세로 시야각(도). 평소(50°)보다 넓혀서 같은 거리에서 액자가 더 작게 보이게 한다.
 * 통로 폭(1.8m) 때문에 벽에서 더 물러날 수 없어서, 액자를 작게 하는 수단은 시야각뿐이다.
 * 시선이 벽에 수직이라 액자 자체는 찌그러지지 않는다.
 */
export const PROJECT_FOV = 60;
/**
 * 액자 앞 거리 범위(m). 통로 폭(1.8m) 때문에 반대편 벽 앞까지만 물러날 수 있다.
 * 시트 레이아웃(세로 화면)은 화면 폭이 좁아 액자가 가로로 넘치지 않도록 반대편 벽 가까이(≈0.1m)까지 더 물러난다.
 * 카메라는 그 벽을 등지고 있어서 벽이 화면에 보이지 않는다.
 */
export const MIN_VIEW_DISTANCE = 0.9;
export const MAX_VIEW_DISTANCE = 1.55;
export const MAX_VIEW_DISTANCE_STACKED = 1.7;

/** 카드를 피한 빈 영역. 시트 레이아웃은 카드가 아래에 깔리고, 그 밖에는 카드가 `side` 쪽에 선다. */
export function freeAreaFor(viewport: Viewport, side: CardSide): FreeArea {
    const {width, height} = viewport;
    const rem = remOf(viewport);
    const top = NAV_BAR_REM * rem;
    if (isStackedLayout(viewport)) {
        return {left: SHEET_SIDE_REM * rem, right: width - SHEET_SIDE_REM * rem, top, bottom: height * (1 - SHEET_RATIO) - SHEET_GAP_REM * rem};
    }
    const edge = CARD_EDGE_REM * rem;
    const cardWidth = (viewport.cardRem ?? (width >= DESKTOP_MIN_WIDTH ? CARD_WIDTH_DESKTOP_REM : CARD_WIDTH_TABLET_REM)) * rem;
    const cardEdge = (viewport.cardEdgeRem ?? CARD_EDGE_REM) * rem;
    const taken = cardEdge + cardWidth + CARD_GAP_REM * rem;
    return {
        left: side === "right" ? edge : taken,
        right: side === "right" ? width - taken : width - edge,
        top,
        bottom: height - edge,
    };
}

/** 액자 한 장: 중심, 크기, 그리고 카메라가 액자 면에 수직으로 바라보는 수평 방향 */
export interface FrameSpec {
    center: THREE.Vector3;
    /** 가로 폭(m)과 세로 높이(m) */
    width: number;
    height: number;
    /** 카메라에서 액자를 향하는 수평 단위 벡터. 액자 면에 수직이다. (통로 벽 액자는 ±z) */
    lookDirection: THREE.Vector3;
}

/** 액자 앞 거리 범위(m) */
export interface DistanceRange {
    min: number;
    max: number;
    /** 시트 레이아웃(세로 화면)에서의 최대 거리 */
    maxStacked: number;
}

/** 통로 벽 액자(프로젝트)의 거리 범위. 통로 폭(1.8m)에 맞춘 값이다. */
export const PROJECT_DISTANCE_RANGE: DistanceRange = {
    min: MIN_VIEW_DISTANCE,
    max: MAX_VIEW_DISTANCE,
    maxStacked: MAX_VIEW_DISTANCE_STACKED,
};

/**
 * 액자(frame)를 화면의 빈 영역 중앙에 앉히는 정면 시점. (통로 벽에 걸린 프로젝트 액자)
 * @param frame 액자의 월드 바운딩 박스
 * @param side 카드가 서는 쪽(액자는 반대편 빈 영역에 놓인다)
 * @param corridorAxisZ 통로 중앙 축의 z. 액자가 이 축보다 +z 쪽 벽에 있으면 +z 를 바라본다.
 */
export function composeProjectView(
    frame: THREE.Box3,
    side: CardSide,
    viewport: Viewport,
    corridorAxisZ: number,
): ComposedView {
    const center = frame.getCenter(new THREE.Vector3());
    const size = frame.getSize(new THREE.Vector3());
    const wallSign = center.z > corridorAxisZ ? 1 : -1; // 카메라가 바라보는 z 방향
    return composeFrameView(
        {center, width: size.x, height: size.y, lookDirection: new THREE.Vector3(0, 0, wallSign)},
        side,
        viewport,
    );
}

/**
 * 메시(액자 한 장짜리 사각형)에서 FrameSpec 을 만든다. 벽에 걸리지 않고 비스듬히 놓인 액자(About 의 Me 액자)용이다.
 * @param mesh 사각형 하나로 된 액자 메시
 * @param viewerPoint 액자를 보게 될 쪽의 한 점. 액자 면의 법선 중 이 점을 향하는 방향을 시선의 반대로 쓴다.
 * @returns 법선이 거의 수직(바닥/천장)이거나 점이 없으면 null
 */
export function frameSpecFromMesh(mesh: THREE.Mesh, viewerPoint: THREE.Vector3): FrameSpec | null {
    const position = mesh.geometry.getAttribute("position");
    if (!position || position.count < 3) return null;
    mesh.updateWorldMatrix(true, false);
    const points = Array.from({length: position.count}, (_, i) =>
        new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld),
    );
    const index = mesh.geometry.index;
    const [a, b, c] = index ? [index.getX(0), index.getX(1), index.getX(2)] : [0, 1, 2];
    const normal = new THREE.Vector3()
        .crossVectors(points[b].clone().sub(points[a]), points[c].clone().sub(points[a]))
        .normalize();
    const horizontal = new THREE.Vector3(normal.x, 0, normal.z);
    if (horizontal.length() < 0.3) return null;
    horizontal.normalize();

    const box = new THREE.Box3().setFromPoints(points);
    const center = box.getCenter(new THREE.Vector3());
    if (horizontal.dot(viewerPoint.clone().sub(center)) < 0) horizontal.negate(); // 보는 쪽을 향하는 법선

    // 가로 폭은 면과 나란한 수평 방향으로 잰 길이, 높이는 세로 길이를 뒤로 기운 각도로 보정한 값
    const tangent = new THREE.Vector3(-horizontal.z, 0, horizontal.x);
    const along = points.map((point) => point.clone().sub(center).dot(tangent));
    const width = Math.max(...along) - Math.min(...along);
    const height = box.getSize(new THREE.Vector3()).y / Math.max(Math.sqrt(1 - normal.y * normal.y), 0.5);
    return {center, width, height, lookDirection: horizontal.negate()};
}

/**
 * 액자 한 장을 화면의 빈 영역에 앉히는 정면 시점. 카메라는 액자 면에 수직인 선 위에서 옆(화면 가로)과 위아래로만 비킨다.
 * @param spec 액자의 중심, 크기, 시선 방향
 * @param side 카드가 서는 쪽(액자는 반대편 빈 영역에 놓인다)
 * @param range 액자 앞 거리 범위. 통로 벽 액자는 통로 폭에 맞춘 기본값을 쓴다.
 */
export function composeFrameView(
    spec: FrameSpec,
    side: CardSide,
    viewport: Viewport,
    range: DistanceRange = PROJECT_DISTANCE_RANGE,
): ComposedView {
    const frameWidth = Math.max(spec.width, 0.1);
    const frameHeight = Math.max(spec.height, 0.1);
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(PROJECT_FOV / 2));
    const {width, height} = viewport;
    const free = freeAreaFor(viewport, side);
    const stacked = isStackedLayout(viewport);

    // 액자가 화면에서 차지할 폭(px): 빈 영역 폭, 높이, (옆 카드 레이아웃은) 화면 폭 한도 중 가장 작은 값
    const wantedWidth = Math.min(
        (free.right - free.left) * FRAME_WIDTH_SHARE,
        (free.bottom - free.top) * FRAME_HEIGHT_SHARE * (frameWidth / frameHeight),
        stacked ? Infinity : width * FRAME_MAX_VIEWPORT_SHARE,
    );
    // 벽에서 카메라까지의 거리(m). 화면 높이 1px 당 길이는 거리에 비례한다.
    const distance = THREE.MathUtils.clamp(
        (frameWidth * (height / 2)) / (tanHalf * Math.max(wantedWidth, 1)),
        range.min,
        stacked ? range.maxStacked : range.max,
    );
    const pixelsPerMeter = (height / 2) / (tanHalf * distance);

    // 액자 중심이 빈 영역 중심에 오도록 카메라를 옆(화면 가로)과 위아래(y)로 비킨다.
    // 화면 오른쪽 = 시선 × 위쪽. (시선이 +z 를 볼 때 -x, -z 를 볼 때 +x)
    // 가로 위치: 시트 레이아웃은 가운데, 옆 카드 레이아웃은 카드 반대편 가장자리 쪽(FRAME_SIDE_ANCHOR).
    // 카드가 오른쪽이면 액자는 왼쪽, 카드가 왼쪽이면 액자는 오른쪽. 빈 영역을 벗어나지 않게 여백을 두고 맞춘다.
    const framePixels = frameWidth * pixelsPerMeter;
    const freeCenterX = (free.left + free.right) / 2;
    let centerX = freeCenterX;
    if (!stacked) {
        const anchorX = (side === "right" ? FRAME_SIDE_ANCHOR : 1 - FRAME_SIDE_ANCHOR) * width;
        const margin = FRAME_EDGE_MARGIN_REM * remOf(viewport);
        const lowest = free.left + framePixels / 2 + margin;
        const highest = free.right - framePixels / 2 - margin;
        centerX = lowest <= highest ? THREE.MathUtils.clamp(anchorX, lowest, highest) : freeCenterX;
    }
    const offsetX = (centerX - width / 2) / pixelsPerMeter;
    const offsetY = (height / 2 - (free.top + free.bottom) / 2) / pixelsPerMeter;
    return placeCamera(spec, distance, offsetX, offsetY);
}

/** 액자 면에 수직인 선 위(액자 앞 distance)에서 옆(offsetX, 화면 가로)과 위아래(offsetY)로 비킨 카메라 */
function placeCamera(spec: FrameSpec, distance: number, offsetX: number, offsetY: number): ComposedView {
    const {center, lookDirection} = spec;
    const right = new THREE.Vector3().crossVectors(lookDirection, new THREE.Vector3(0, 1, 0));
    const position = center
        .clone()
        .addScaledVector(lookDirection, -distance)
        .addScaledVector(right, -offsetX);
    position.y = center.y - offsetY;
    return {position, lookAt: position.clone().addScaledVector(lookDirection, 2), fov: PROJECT_FOV};
}

/** 가운데 구도의 크기 한도: 화면에서 메뉴·가장자리를 뺀 영역 안에서 차지할 최대 비율 */
export interface CenteredShare {
    width: number;
    height: number;
    /** 화면 가장자리 여백(rem). 없으면 옆 카드와 같은 2rem */
    edgeRem?: number;
}

/**
 * 액자를 화면 한가운데(메뉴 막대 아래 영역의 중앙)에 크게 앉히는 정면 시점. 카드 없이 액자 안에 내용을 쓰는 화면(Contact)용이다.
 * 액자 폭은 영역 폭 × share.width, 영역 높이 × share.height 로 잰 폭 중 작은 값이 되도록 거리를 정하고 range 로 자른다.
 * @param fit 액자 전체 대신 액자 안쪽 사각형(캔버스, m)을 영역에 맞춘다. 폭이 좁은 화면(세로·모바일)에서 쓴다.
 *   액자 테두리는 화면 밖으로 조금 나가지만 안쪽 글씨 영역이 화면 폭을 거의 다 쓴다.
 */
export function composeCenteredView(
    spec: FrameSpec,
    viewport: Viewport,
    range: DistanceRange,
    share: CenteredShare,
    fit?: {width: number; height: number},
): ComposedView {
    const frameWidth = Math.max(spec.width, 0.1);
    const frameHeight = Math.max(spec.height, 0.1);
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(PROJECT_FOV / 2));
    const {width, height} = viewport;
    const rem = remOf(viewport);
    const edge = (share.edgeRem ?? CARD_EDGE_REM) * rem;
    const free: FreeArea = {left: edge, right: width - edge, top: NAV_BAR_REM * rem, bottom: height - edge};
    // 영역에 맞출 대상: 액자 전체, 또는 fit 사각형. 거리는 액자 폭 기준이라 대상 폭에서 액자 폭으로 환산한다.
    const target = fit ?? {width: frameWidth, height: frameHeight};
    const wantedTargetWidth = Math.min(
        (free.right - free.left) * share.width,
        (free.bottom - free.top) * share.height * (target.width / target.height),
    );
    const wantedWidth = wantedTargetWidth * (frameWidth / target.width);
    const distance = THREE.MathUtils.clamp(
        (frameWidth * (height / 2)) / (tanHalf * Math.max(wantedWidth, 1)),
        range.min,
        fit ? range.maxStacked : range.max,
    );
    const pixelsPerMeter = (height / 2) / (tanHalf * distance);
    const offsetX = ((free.left + free.right) / 2 - width / 2) / pixelsPerMeter;
    const offsetY = (height / 2 - (free.top + free.bottom) / 2) / pixelsPerMeter;
    return placeCamera(spec, distance, offsetX, offsetY);
}

/**
 * 액자 면 위의 사각형(액자 중심 기준 가로 × 세로, 단위 m)의 월드 꼭짓점 4개. 액자 안쪽 캔버스에 DOM 을 맞출 때 쓴다.
 * 순서: 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래 (카메라에서 본 방향)
 */
export function framePlaneCorners(spec: FrameSpec, width: number, height: number): THREE.Vector3[] {
    const right = new THREE.Vector3().crossVectors(spec.lookDirection, new THREE.Vector3(0, 1, 0));
    const corner = (sx: number, sy: number) =>
        spec.center.clone().addScaledVector(right, (sx * width) / 2).setY(spec.center.y + (sy * height) / 2);
    return [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)];
}

/** 카메라에서 본 액자 면 사각형의 화면 좌표(px). 면이 시선에 수직이면 축에 나란한 직사각형이다. */
export function planeScreenRect(camera: THREE.PerspectiveCamera, corners: THREE.Vector3[], viewport: Viewport) {
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    const points = corners.map((corner) => {
        const p = corner.clone().project(camera);
        return {x: (p.x * 0.5 + 0.5) * viewport.width, y: (1 - (p.y * 0.5 + 0.5)) * viewport.height};
    });
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    return {left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys)};
}

/** 검증용: 주어진 시점에서 액자가 화면에 차지하는 사각형(px) */
export function frameScreenRect(frame: THREE.Box3, view: ComposedView, viewport: Viewport) {
    const camera = new THREE.PerspectiveCamera(view.fov, viewport.width / viewport.height, 0.1, 1000);
    camera.position.copy(view.position);
    camera.lookAt(view.lookAt);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const x of [frame.min.x, frame.max.x]) {
        for (const y of [frame.min.y, frame.max.y]) {
            for (const z of [frame.min.z, frame.max.z]) {
                const p = new THREE.Vector3(x, y, z).project(camera);
                const sx = (p.x * 0.5 + 0.5) * viewport.width;
                const sy = (1 - (p.y * 0.5 + 0.5)) * viewport.height;
                minX = Math.min(minX, sx);
                maxX = Math.max(maxX, sx);
                minY = Math.min(minY, sy);
                maxY = Math.max(maxY, sy);
            }
        }
    }
    return {minX, maxX, minY, maxY};
}
