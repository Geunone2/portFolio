import * as THREE from "three";
import {gsap} from "gsap";
import type {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {
    DEFAULT_TRAVEL_SPEED,
    TURN_AROUND_MIN_DISTANCE,
    TURN_AROUND_THRESHOLD,
    stopTravelPlan,
    travelSeconds,
    turnSeconds,
    turnWindows,
    windowedYaw,
} from "./cameraTravel.ts";
import {BASE_FOV, LOOK_DISTANCE, type CameraView} from "./stops.ts";

/**
 * 제자리 회전(둘러보기)을 켜고 끈다. 프로젝트 정면 시점만 빼고 모든 정류장에서 켠다.
 * 드래그 방향으로 장면이 따라오도록 rotateSpeed 를 음수로 둔다.
 * 켤 때는 시선 목표점을 카메라 바로 앞(LOOK_DISTANCE)으로 옮긴다. 거리 제한(min/maxDistance)이 걸린 채로
 * 목표점이 멀리 있으면 OrbitControls 가 카메라를 목표점 쪽으로 끌어당기기 때문이다. (시선 방향은 그대로)
 */
export function setLookAround(controls: OrbitControls, on: boolean, camera?: THREE.PerspectiveCamera) {
    if (on && camera) {
        const direction = controls.target.clone().sub(camera.position);
        if (direction.lengthSq() < 1e-9) camera.getWorldDirection(direction);
        controls.target.copy(camera.position).addScaledVector(direction.normalize(), LOOK_DISTANCE);
    }
    controls.enableRotate = on;
    controls.enableDamping = !on; // 렌더 루프에서 update()를 호출하지 않으므로 회전 중에는 감쇠를 끈다
    controls.rotateSpeed = on ? -0.4 : 1;
    controls.minDistance = on ? LOOK_DISTANCE : 0;
    controls.maxDistance = on ? LOOK_DISTANCE : Infinity;
    controls.minPolarAngle = on ? Math.PI / 2 - 0.3 : 0;
    controls.maxPolarAngle = on ? Math.PI / 2 + 0.3 : Math.PI;
}

const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export interface TravelOptions {
    /**
     * true: 먼저 진행 방향(통로 축 ±x)으로 시선을 맞추고, 걷는 동안 서서히 목적지 시선으로 돌린다. (프로젝트 선택)
     * false: 현재 시선에서 목적지 시선으로 가장 짧게 돌린다. (입구/가운데/끝 이동)
     */
    alignToWalk?: boolean;
    /**
     * true: 정류장 간 이동. 시작 → 입구의 가속·최고 속도를 그대로 쓰고(거리가 길면 최고 속도 구간만 늘어난다),
     *       진행 방향을 등지고 있으면 먼저 돌아서 걷다가 도착 직전에 목적지 시선으로 돈다. (cameraTravel.ts)
     * false: 프로젝트 이동. 이동 시간 = 거리 ÷ 평균 속도 (최소 시간/회전 시간 하한, 상한 있음)
     */
    stopMotion?: boolean;
    /**
     * true: 이동 거리가 TURN_AROUND_MIN_DISTANCE 보다 짧아도 진행 방향을 등지고 있으면 돌아서 걷는다.
     * 끝(Contact)은 구도에 따라 위치가 2.9~4.3m 앞뒤로 달라져 길목 끝까지 거리가 짧아질 수 있지만,
     * 끝에서 돌아 나올 때는 항상 입구 쪽을 보며 걷는다. (뒷걸음질 아님)
     */
    forceTurnAround?: boolean;
    /** 평균 이동 속도(m/s). 정류장 이동은 시작 → 입구의 평균 속도가 기준이다. */
    speed?: number;
    /** 지정하면 이동 시간 모델 대신 이 시간(초)으로 이동한다. (입장 연출) */
    duration?: number;
}

/**
 * 이동하면서 시선을 서서히 바꾸는 카메라 이동.
 * 위치와 시선(yaw/pitch)을 하나의 진행도(p)로 함께 보간하므로 "도착한 뒤에 시점이 바뀌는" 구간이 없다.
 * (옛 cameraAnimation 은 시선 목표점을 최종 목표로 곧장 보간해서, 목표점이 카메라 가까이 있을 때
 *  출발 직후 시선이 홱 돌아가거나 도착 직전에 한꺼번에 돌아간다.)
 * 이동하는 동안 controls 를 끄고, 도착하면 다시 켠 뒤 onComplete 를 부른다. 반환값(tween)을 kill 하면 이동을 멈춘다.
 */
export function travelToView(
    camera: THREE.PerspectiveCamera,
    controls: OrbitControls,
    view: CameraView,
    onComplete: () => void,
    {alignToWalk = false, stopMotion = false, forceTurnAround = false, speed = DEFAULT_TRAVEL_SPEED, duration: fixedDuration}: TravelOptions = {},
): gsap.core.Tween {
    const start = camera.position.clone();
    // 프로젝트를 볼 때는 시야각을 넓히고, 나올 때는 평소 값으로 되돌린다. (위치/시선과 같은 진행도로 함께 보간)
    const startFov = camera.fov;
    const endFov = view.fov ?? BASE_FOV;
    const startDir = controls.target.clone().sub(start);
    const startYaw = Math.atan2(startDir.z, startDir.x);
    const startPitch = Math.asin(THREE.MathUtils.clamp(startDir.y / (startDir.length() || 1), -1, 1));

    const endDir = view.lookAt.clone().sub(view.position);
    const endLength = endDir.length();
    const endPitch = Math.asin(THREE.MathUtils.clamp(endDir.y / (endLength || 1), -1, 1));
    // 이동 중 시선 목표점 거리. 도착하면 view.lookAt 으로 맞추므로(방향은 같다) 눈에 띄는 변화는 없다.
    const gazeLength = Math.max(endLength, 1);

    const dx = view.position.x - start.x;
    const distance = Math.abs(dx);
    const walkTarget = dx >= 0 ? 0 : Math.PI;
    // 정류장 이동에서 진행 방향을 등지고 있으면(예: 뒤로 갈 때 끝이나 입구의 안쪽 시선) 먼저 돌아서 걷는다.
    const turnsAround =
        stopMotion &&
        (distance >= TURN_AROUND_MIN_DISTANCE || forceTurnAround) &&
        Math.abs(wrapAngle(walkTarget - startYaw)) > TURN_AROUND_THRESHOLD;
    const viaWalk = (alignToWalk && distance > 0.2) || turnsAround;

    // 시선 경로: 시작 → (진행 방향) → 목적지. 각도 비율로 진행도를 나눠 회전 속도가 일정하다.
    const walkYaw = viaWalk ? startYaw + wrapAngle(walkTarget - startYaw) : startYaw;
    const endYaw = walkYaw + wrapAngle(Math.atan2(endDir.z, endDir.x) - walkYaw);
    const alignAngle = Math.abs(walkYaw - startYaw);
    const turnAngle = Math.abs(endYaw - walkYaw);
    const alignShare = alignAngle + turnAngle > 1e-6 ? alignAngle / (alignAngle + turnAngle) : 0;
    const yawAt = (p: number) => {
        if (alignShare > 0 && p < alignShare) return startYaw + (walkYaw - startYaw) * (p / alignShare);
        return walkYaw + (endYaw - walkYaw) * (alignShare >= 1 ? 1 : (p - alignShare) / (1 - alignShare));
    };

    // 정류장 이동: 시작 → 입구와 같은 가속·최고 속도(회전이 크면 회전 시간 아래로는 줄이지 않는다).
    // 프로젝트 이동: 평균 속도 기준 시간에 최소/상한이 있고 power1.inOut 으로 움직인다.
    const travelDistance = start.distanceTo(view.position);
    const turnTotal = alignAngle + turnAngle;
    const plan = stopMotion ? stopTravelPlan(travelDistance, speed) : null;
    const duration = fixedDuration ?? (plan ? Math.max(plan.seconds, turnSeconds(turnTotal)) : travelSeconds(travelDistance, turnTotal, speed));
    const ease = plan ? plan.ease : gsap.parseEase("power1.inOut");
    // 돌아서 걷는 이동은 시선을 진행도가 아니라 시간 기준 일정(돌아서기 → 걷기 → 도착 시선)으로 돌린다.
    const windows = turnsAround ? turnWindows(alignAngle, turnAngle, duration) : null;

    controls.enabled = false;
    const clock = {t: 0}; // 시간 진행도(0..1). 위치/시선/시야각의 이동 진행도(p)는 여기에 ease 를 적용한 값이다.
    return gsap.to(clock, {
        t: 1,
        duration,
        ease: "none",
        onUpdate: () => {
            const p = ease(clock.t);
            camera.position.lerpVectors(start, view.position, p);
            const yaw = windows ? windowedYaw(clock.t, startYaw, walkYaw, endYaw, windows) : yawAt(p);
            const pitch = startPitch + (endPitch - startPitch) * p;
            const horizontal = Math.cos(pitch) * gazeLength;
            controls.target.set(
                camera.position.x + Math.cos(yaw) * horizontal,
                camera.position.y + Math.sin(pitch) * gazeLength,
                camera.position.z + Math.sin(yaw) * horizontal,
            );
            camera.lookAt(controls.target);
            if (startFov !== endFov) {
                camera.fov = startFov + (endFov - startFov) * p;
                camera.updateProjectionMatrix();
            }
        },
        onComplete: () => {
            if (camera.fov !== endFov) {
                camera.fov = endFov;
                camera.updateProjectionMatrix();
            }
            camera.position.copy(view.position);
            controls.target.copy(view.lookAt);
            camera.lookAt(controls.target);
            controls.enabled = true;
            controls.update();
            onComplete();
        },
    });
}
