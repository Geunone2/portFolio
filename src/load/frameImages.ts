import * as THREE from "three";
import {loadHighQualityTexture} from "../utils/loadHightQualityTexture.ts";

/**
 * 액자 이미지 교체. 모델을 불러온 직후 loadGLTFModel 이 호출한다.
 *
 * textureConfig.ts 는 About 사진(Me.jpeg)만 다루고, 프로젝트 액자와 Contact 액자는 이 파일이 덮어쓴다.
 * - 프로젝트 3개: 각 GitHub 저장소의 로고. 작은 로고는 액자 가로세로 비율의 배경 위에 가운데 정렬로 합성한 이미지를 쓴다.
 *   (합성 방법: 저장소 로고 → 가로폭 80%, 배경은 브랜드를 옅게 푼 색)
 *   RE:BOOT 는 오른쪽 벽(들어가며 -x 를 볼 때) 첫 번째 자리인 simon 액자(0.45×0.59m)에 걸어 세로로 긴 이미지를 쓴다.
 * - 프로젝트에서 빠진 액자(Skills, LowPoly)와 다른 장식 액자: glTF 의 원래 그림(구운 텍스처)을 그대로 둔다.
 * - Contact(끝 벽 액자): 빈 액자(EmptyFrame.webp)로 바꾼다. 아래 applyEmptyFrames 참고.
 *
 * meshes 는 액자 메시의 이름이다. glTF 원래 이름이며, 로더는 이 메시들의 이름을 바꾸지 않는다.
 */
interface FrameImage {
    meshes: string[];
    path: string;
    /**
     * 벽에서 튀어나온 두께(m)를 이 값으로 줄인다. wall 은 액자가 걸린 벽이 있는 z 방향(+1 이면 벽이 +z 쪽).
     * CAVAC 액자(squirrel)는 두꺼운 깊은 액자(벽에서 7.8cm)라 얇은 다른 액자(RE:BOOT 0.3cm, NextFrame 2cm)에 비해 혼자 튀어나온다.
     */
    flatten?: {depth: number; wall: 1 | -1};
}

/**
 * 메시를 벽 쪽 뒷면을 기준으로 깊이(월드 z)만 눌러 납작하게 만든다. 지오메트리는 같은 모양의 다른 액자(Object010_squirrel)와 공유하므로 복제해서 바꾼다.
 * 벽에 닿은 뒷면은 그대로고 앞면만 벽 쪽으로 당겨지므로 액자는 벽에서 떨어지지 않는다.
 */
function flattenDepth(mesh: THREE.Mesh, {depth, wall}: {depth: number; wall: 1 | -1}) {
    mesh.updateWorldMatrix(true, false);
    const toWorld = mesh.matrixWorld;
    const toLocal = toWorld.clone().invert();
    const geometry = mesh.geometry.clone();
    const position = geometry.getAttribute("position");
    const point = new THREE.Vector3();
    const worldZ = Array.from({length: position.count}, (_, i) => point.fromBufferAttribute(position, i).applyMatrix4(toWorld).z);
    const back = wall > 0 ? Math.max(...worldZ) : Math.min(...worldZ);
    const front = wall > 0 ? Math.min(...worldZ) : Math.max(...worldZ);
    const thickness = Math.abs(back - front);
    if (thickness <= depth) return;
    const factor = depth / thickness;
    for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(toWorld);
        point.z = back + (point.z - back) * factor;
        point.applyMatrix4(toLocal);
        position.setXYZ(i, point.x, point.y, point.z);
    }
    position.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    mesh.geometry = geometry;
}

const TEXTURES = "/assets/textures";

export const FRAME_IMAGES: FrameImage[] = [
    // CAVAC (벽이 +z 쪽. 튀어나온 7.8cm 를 NextFrame 액자와 같은 2cm 로 줄인다)
    {meshes: ["Object005_squirrel_manual_bake_0"], path: `${TEXTURES}/frame-cavac.png`, flatten: {depth: 0.02, wall: 1}},
    // RE:BOOT (오른쪽 벽 첫 번째 액자 자리. 원래 tess 액자는 원래 그림으로 되돌아간다)
    {meshes: ["SIMON_AND_JAKE_simon_manual_bake_0"], path: `${TEXTURES}/frame-reboot.png`},
    // NextFrame (저장소 logo.png 1024×1024 를 WebP q92 로 변환)
    {meshes: ["Loveknot_and_tess_Loveknot_Manual_Bake_0"], path: `${TEXTURES}/NextFrame.webp`},
];

/**
 * 모델의 액자 이미지를 위 목록으로 바꾼다. 같은 재질을 쓰는 다른 액자가 따라 바뀌지 않도록 재질을 복제한다.
 * 모델이 아직 씬에 붙기 전(렌더 전)에도 쓰므로 먼저 월드 행렬을 갱신한다.
 */
export async function applyFrameImages(root: THREE.Object3D): Promise<void> {
    root.updateMatrixWorld(true);
    const textureLoader = new THREE.TextureLoader();
    await Promise.all(
        FRAME_IMAGES.map(async ({meshes, path, flatten}) => {
            const mesh = meshes.map((name) => root.getObjectByName(name)).find((object): object is THREE.Mesh => object instanceof THREE.Mesh);
            if (!mesh) return;
            const texture = await loadHighQualityTexture(textureLoader, path);
            const material = (mesh.material as THREE.MeshStandardMaterial).clone();
            material.map = texture;
            material.needsUpdate = true;
            mesh.material = material;
            if (flatten) flattenDepth(mesh, flatten);
        }),
    );
}

/**
 * 빈 액자로 바꿀 액자. 지금은 Contact(끝 벽 액자) 하나다.
 * (2026-12-01: 길목의 장식 액자 7개도 한 번 바꿨다가 사용자가 Contact 만 남기고 모두 원래대로 되돌렸다.)
 * names 는 액자 메시의 glTF 원래 이름이고, wall 은 액자가 걸린 벽이 있는 쪽이다.
 * "+z"/"-z" 는 통로 벽, "-x" 는 끝 벽이다. 판은 벽의 반대쪽(통로 안/끝 홀 쪽)을 본다.
 */
type Wall = "+z" | "-z" | "-x";
interface EmptyFrameTarget {
    names: string[];
    wall: Wall;
}
export const EMPTY_FRAMES: EmptyFrameTarget[] = [
    {names: ["end_frame_end_frame_manual_bake_0"], wall: "-x"}, // x -12.56, 1.17×0.65m, 끝 홀 쪽(+x)을 본다
];

/** 빈 액자 원본(EmptyFrame.png → WebP q92)을 바깥 테두리에 맞춰 자른 크기와, 모서리로 쓰는 테두리 두께(px) */
const EMPTY_FRAME_PATH = `${TEXTURES}/EmptyFrame.webp`;
const SLICE_PX = 92;
/** 액자 테두리 폭(m): 짧은 변의 7%, 단 3.5~6.5cm. 큰 액자도 테두리만 두꺼워지지 않게 한다. */
const borderMeters = (shortSide: number) => Math.min(Math.max(shortSide * 0.07, 0.035), 0.065);
/** 텍스처 해상도(픽셀/m) */
const PIXELS_PER_METER = 1000;
/** 벽에서 떼어 놓는 거리(m). 벽면과 겹쳐 깜박이지 않을 만큼만. */
const WALL_GAP = 0.008;

/**
 * 빈 액자 안쪽 색. 원본은 가운데가 투명인데, 구운 벽 텍스처에는 원래 액자가 있던 자리에 어두운 그림자가 구워져 있어 비치면 새까맣게 보인다.
 * 그래서 프로젝트 로고 액자의 바탕(frame-cavac 의 #F7F3EC)과 같은 따뜻한 흰색으로 채운다.
 */
const EMPTY_FRAME_FILL = "#F7F3EC";

/**
 * 원본 빈 액자를 9조각으로 나눠 임의의 가로세로 비율로 만든다. 모서리는 비율을 지키고, 변은 길이 방향으로만 늘려 테두리 두께가 균일하다.
 * 가운데는 EMPTY_FRAME_FILL 로 채운다.
 */
function emptyFrameCanvas(source: HTMLImageElement, width: number, height: number, border: number): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(Math.round(width * PIXELS_PER_METER), 8);
    canvas.height = Math.max(Math.round(height * PIXELS_PER_METER), 8);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("2D 캔버스를 만들 수 없습니다");
    context.imageSmoothingQuality = "high";
    const tb = Math.round(border * PIXELS_PER_METER); // 목적지 테두리 두께(px)
    const sw = source.naturalWidth;
    const sh = source.naturalHeight;
    const s = SLICE_PX;
    const w = canvas.width;
    const h = canvas.height;
    // 안쪽 바탕: 테두리 안쪽 선 밑으로 조금 파고들게 칠해서 틈이 보이지 않게 한다.
    const tuck = Math.round(tb * 0.5);
    context.fillStyle = EMPTY_FRAME_FILL;
    context.fillRect(tb - tuck, tb - tuck, w - 2 * (tb - tuck), h - 2 * (tb - tuck));
    const draw = (sx: number, sy: number, sW: number, sH: number, dx: number, dy: number, dW: number, dH: number) =>
        context.drawImage(source, sx, sy, sW, sH, dx, dy, dW, dH);
    // 모서리 4개
    draw(0, 0, s, s, 0, 0, tb, tb);
    draw(sw - s, 0, s, s, w - tb, 0, tb, tb);
    draw(0, sh - s, s, s, 0, h - tb, tb, tb);
    draw(sw - s, sh - s, s, s, w - tb, h - tb, tb, tb);
    // 변 4개(길이 방향으로 늘림)
    draw(s, 0, sw - 2 * s, s, tb, 0, w - 2 * tb, tb);
    draw(s, sh - s, sw - 2 * s, s, tb, h - tb, w - 2 * tb, tb);
    draw(0, s, s, sh - 2 * s, 0, tb, tb, h - 2 * tb);
    draw(sw - s, s, s, sh - 2 * s, w - tb, tb, tb, h - 2 * tb);
    return canvas;
}

const loadImage = (path: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`이미지를 불러오지 못했습니다: ${path}`));
        image.src = path;
    });

/**
 * 지정한 액자를 숨기고 같은 자리에 빈 액자 판을 세운다.
 * 원래 액자는 틀과 그림이 한 덩어리(구운 텍스처)라 이미지를 바꾸면 틀 모양이 어긋나므로, 메시는 숨기고 새 판을 겹친다.
 * 숨긴 메시도 씬에 남아 있어서 그 지오메트리를 쓰는 구도 계산(Contact 의 액자 크기/캔버스 위치)은 그대로 동작한다.
 * 판은 모델 루트에 붙고(루트는 변환이 없어 월드 좌표와 같다), 벽(원래 액자 뒷면)에서 8mm 떨어진 정면에 서며, 크기는 원래 액자 바깥 크기와 같다. 재질은 원래 액자 것을 복제해 조명 반응을 맞춘다.
 * 안쪽은 따뜻한 흰색 바탕이라 판 가운데는 불투명하고, 테두리 바깥 가장자리만 투명하다.
 */
export async function applyEmptyFrames(root: THREE.Object3D): Promise<void> {
    root.updateMatrixWorld(true);
    const source = await loadImage(EMPTY_FRAME_PATH);
    for (const {names, wall} of EMPTY_FRAMES) {
        const mesh = names.map((name) => root.getObjectByName(name)).find((object): object is THREE.Mesh => object instanceof THREE.Mesh);
        if (!mesh || root.getObjectByName(`EmptyFrame_${mesh.name}`)) continue; // 이미 교체했으면 건너뛴다
        const box = new THREE.Box3().setFromObject(mesh);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const alongX = wall.endsWith("x"); // 벽이 x 축에 수직이면 액자 가로는 z 방향
        const width = alongX ? size.z : size.x;
        const sign = wall.startsWith("+") ? 1 : -1; // 벽이 + 쪽이면 1

        const texture = new THREE.CanvasTexture(emptyFrameCanvas(source, width, size.y, borderMeters(Math.min(width, size.y))));
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        const material = (mesh.material as THREE.MeshStandardMaterial).clone();
        material.map = texture;
        material.transparent = true;
        material.alphaTest = 0.02;
        material.needsUpdate = true;

        const plate = new THREE.Mesh(new THREE.PlaneGeometry(width, size.y), material);
        plate.name = `EmptyFrame_${mesh.name}`;
        const wallPosition = alongX ? (sign > 0 ? box.max.x : box.min.x) : sign > 0 ? box.max.z : box.min.z;
        const offset = wallPosition - sign * WALL_GAP;
        if (alongX) {
            plate.position.set(offset, center.y, center.z);
            plate.rotation.y = sign > 0 ? -Math.PI / 2 : Math.PI / 2; // 기본 PlaneGeometry 는 +z 를 본다. -x 벽의 판은 +x 쪽을 본다.
        } else {
            plate.position.set(center.x, center.y, offset);
            if (sign > 0) plate.rotation.y = Math.PI; // +z 벽의 판은 -z 쪽을 봐야 한다.
        }
        root.add(plate);
        mesh.visible = false;
    }
}
