import type * as THREE from "three";

/**
 * 액자 선택 판정
 *
 * 입구/길목 끝에서도 액자를 누를 수 있으므로, 벽 너머에 있는 액자가 눌리지 않게 가려짐을 판정한다.
 * 광선에 맞은 물체를 가까운 순서로 보면서 첫 액자를 찾고, 그 액자보다 `tolerance` 이상 앞에 다른 물체가 있으면
 * 가려진 것으로 본다. 액자 바로 앞의 테두리/유리 같은 장식은 `tolerance` 안이라 가리지 않는 것으로 친다.
 * 보이지 않는 물체(자기 또는 부모가 visible=false)는 무시한다.
 */

/** 액자보다 이만큼(m) 이상 앞에 있는 물체는 액자를 가린 것으로 본다 */
export const FRAME_OCCLUSION_TOLERANCE = 0.3;

export function isVisibleInScene(object: THREE.Object3D | null): boolean {
    for (let current = object; current; current = current.parent) {
        if (!current.visible) return false;
    }
    return true;
}

/**
 * @param hits 카메라에서 가까운 순으로 정렬된 광선 교차 목록(Raycaster.intersectObjects 결과)
 * @param keyOf 물체 이름으로 액자 키를 돌려주는 함수. 액자가 아니면 undefined
 */
export function pickFrameKey<K>(
    hits: readonly THREE.Intersection[],
    keyOf: (meshName: string) => K | undefined,
    tolerance = FRAME_OCCLUSION_TOLERANCE,
): K | null {
    const visible = hits.filter((hit) => isVisibleInScene(hit.object));
    for (const hit of visible) {
        const key = keyOf(hit.object.name);
        if (key === undefined) continue;
        const blocked = visible.some((other) => keyOf(other.object.name) === undefined && hit.distance - other.distance > tolerance);
        return blocked ? null : key;
    }
    return null;
}
