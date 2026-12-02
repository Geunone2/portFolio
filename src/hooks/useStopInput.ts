import {useEffect, useState, type RefObject} from "react";
import * as THREE from "three";
import type {OrbitControls} from "three/addons/controls/OrbitControls.js";
import type {CameraRig} from "../camera/cameraRig.ts";
import {pickFrameKey} from "../camera/framePicking.ts";
import {isFixedView} from "../camera/stopComposition.ts";
import {PROJECT_BY_MESH, PROJECT_CLICK_STOPS, type ProjectKey} from "../camera/stops.ts";
import {getIntersectedObjects, getMousePosition} from "../utils/raycaster.ts";

/**
 * 휠 이벤트가 이 간격(ms) 안에 이어지면 같은 제스처로 본다. (트랙패드는 손을 뗀 뒤에도 관성 이벤트가 이어진다)
 * 한 제스처는 정류장 한 칸만 움직이고, 이동 중에 시작되었거나 이어진 제스처는 다음 이동으로 넘어가지 않는다.
 */
const WHEEL_GESTURE_GAP_MS = 150;
/** 방향키(←/→)로 둘러보는 속도(rad/s). 한 바퀴에 약 4초 */
const KEY_TURN_SPEED = 1.6;
/** 드래그 회전과 같은 감도: rotateSpeed(0.4) × 2π */
const WHEEL_TURN_RATE = 2 * Math.PI * 0.4;

interface UseStopInputParams {
    enabled: boolean;
    canvasRef: RefObject<HTMLCanvasElement | null>;
    cameraRef: RefObject<THREE.PerspectiveCamera | null>;
    controlsRef: RefObject<OrbitControls | null>;
    sceneRef: RefObject<THREE.Scene | null>;
    rigRef: RefObject<CameraRig | null>;
    selectProject: (key: ProjectKey) => void;
    stepProject: (delta: 1 | -1) => void;
    stepStop: (delta: 1 | -1) => void;
    leaveProject: () => void;
}

/**
 * 입력 연결: 화면 상태는 모르고, 입력을 정류장 이동과 시선 회전으로 바꾼다.
 * - 휠: 한 번의 제스처 = 정류장 한 칸. 가로로 미는 제스처(트랙패드 가로 스와이프, Shift+휠)는 둘러보기.
 * - 키보드: ↑/↓(PageUp/PageDown) 정류장 이동, ←/→ 누르는 동안 둘러보기(프로젝트에서는 이전/다음 프로젝트), Esc 프로젝트 닫기.
 * - 드래그 둘러보기: OrbitControls 의 제자리 회전(카메라 장치가 정류장마다 켜고 끈다).
 * - 액자 클릭/호버: 입구·가운데·길목 끝에서만, 벽 너머에 가려진 액자는 고르지 않는다.
 * 이동 중 입력은 무시한다. 반환값 hoverKey 는 커서가 올라가 있는 액자(없으면 null)다.
 */
export function useStopInput({enabled, canvasRef, cameraRef, controlsRef, sceneRef, rigRef, selectProject, stepProject, stepStop, leaveProject}: UseStopInputParams) {
    const [hoverKey, setHoverKey] = useState<ProjectKey | null>(null);

    useEffect(() => {
        if (!enabled) return;
        const canvas = canvasRef.current;
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        const scene = sceneRef.current;
        if (!canvas || !camera || !controls || !scene) return;

        const raycaster = new THREE.Raycaster();
        let down: { x: number; y: number } | null = null;

        // 입구/길목 끝에서도 누를 수 있으므로 벽 너머에 가려진 액자는 고르지 않는다. (framePicking.ts)
        const pickProject = (event: MouseEvent): ProjectKey | null =>
            pickFrameKey(
                getIntersectedObjects(raycaster, getMousePosition(event, canvas), camera, scene.children),
                (meshName) => PROJECT_BY_MESH.get(meshName),
            );

        const canClickFrames = () => {
            const rig = rigRef.current;
            return !!rig && !rig.isTraveling && PROJECT_CLICK_STOPS.includes(rig.state.stop);
        };

        // 둘러보기 가능 여부: 프로젝트/About/끝 정면 시점이 아니고 이동이 끝났을 때
        const canLookAround = () => {
            const rig = rigRef.current;
            if (!rig || rig.isTraveling) return false;
            const {stop} = rig.state;
            return stop !== "project" && !isFixedView(stop);
        };

        const onPointerDown = (event: PointerEvent) => {
            if (event.target === canvas) down = {x: event.clientX, y: event.clientY};
        };

        const onClick = (event: MouseEvent) => {
            if (event.target !== canvas) return;
            const moved = down ? Math.hypot(event.clientX - down.x, event.clientY - down.y) : 0;
            down = null;
            if (moved > 6 || !canClickFrames()) return; // 드래그 회전은 클릭으로 보지 않는다
            const key = pickProject(event);
            if (key) selectProject(key);
        };

        const onMouseMove = (event: MouseEvent) => {
            // 커서가 메뉴·카드 같은 화면 위 요소로 옮겨 가면 액자에서 벗어난 것이다. (커서 모양은 그 요소가 정한다)
            if (event.target !== canvas) {
                setHoverKey((prev) => (prev === null ? prev : null));
                return;
            }
            // 둘러볼 수 있을 때만 grab 커서, 액자를 고를 수 있는 정류장에서는 액자 위에서 pointer
            const lookingAround = canLookAround();
            const overKey = lookingAround && canClickFrames() ? pickProject(event) : null;
            canvas.style.cursor = lookingAround ? (overKey ? "pointer" : "grab") : "default";
            setHoverKey((prev) => (prev === overKey ? prev : overKey));
        };

        /** 시선을 제자리에서 좌우로 돌린다. 양수가 오른쪽. (드래그 회전과 달리 카메라 위치는 움직이지 않는다) */
        const turnView = (angle: number) => {
            if (angle === 0 || !canLookAround()) return;
            const direction = controls.target.clone().sub(camera.position);
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            controls.target.set(
                camera.position.x + direction.x * cos - direction.z * sin,
                camera.position.y + direction.y,
                camera.position.z + direction.x * sin + direction.z * cos,
            );
            controls.update();
        };

        // 휠 한 번의 제스처 = 정류장 한 칸. 이동 중이거나 직전 제스처의 관성 이벤트는 무시하고,
        // 가로로 미는 제스처(트랙패드 가로 스와이프, Shift+휠)는 이동이 아니라 둘러보기로 쓴다.
        let lastWheelAt = 0;
        let gestureConsumed = false;
        const onWheel = (event: WheelEvent) => {
            if (event.target !== canvas) return;

            const now = performance.now();
            if (now - lastWheelAt >= WHEEL_GESTURE_GAP_MS) gestureConsumed = false;
            lastWheelAt = now;
            if (gestureConsumed) return;
            if (rigRef.current?.isTraveling) {
                gestureConsumed = true; // 이동 중에 이어진 입력은 방금 이동의 관성으로 보고 버린다
                return;
            }

            if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
                turnView((WHEEL_TURN_RATE * event.deltaX) / canvas.clientHeight);
                return;
            }
            if (Math.abs(event.deltaY) < 10) return;
            gestureConsumed = true;
            stepStop(event.deltaY > 0 ? 1 : -1);
        };

        // 키보드: ←/→ 누르는 동안 둘러보기, ↑/↓(PageUp/PageDown)로 정류장 이동. 입력창/슬라이더에서는 쓰지 않는다.
        const held = new Set<string>();
        let keyFrame = 0;
        let keyLast = 0;
        const keyLoop = (time: number) => {
            const dt = Math.min((time - keyLast) / 1000, 0.05);
            keyLast = time;
            turnView(((held.has("ArrowRight") ? 1 : 0) - (held.has("ArrowLeft") ? 1 : 0)) * KEY_TURN_SPEED * dt);
            keyFrame = held.size > 0 ? requestAnimationFrame(keyLoop) : 0;
        };
        const isTyping = (target: EventTarget | null) =>
            target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
        const onKeyDown = (event: KeyboardEvent) => {
            const rig = rigRef.current;
            if (!rig || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
            if (event.key === "Escape") {
                // 열려 있는 대화상자가 있으면 그 대화상자가 Esc 를 처리하고, 없으면 프로젝트에서 들어왔던 정류장으로 돌아간다.
                if (document.querySelector('[role="dialog"]')) return;
                if (rig.state.stop === "project" && !rig.isTraveling) {
                    event.preventDefault();
                    leaveProject();
                }
                return;
            }
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault();
                const {stop} = rig.state;
                if (stop === "project") {
                    // 프로젝트 화면에서는 둘러보기가 꺼져 있으므로 ←/→ 를 이전/다음 프로젝트에 쓴다
                    if (!event.repeat) stepProject(event.key === "ArrowRight" ? 1 : -1);
                    return;
                }
                if (isFixedView(stop)) return; // About/끝도 시점이 고정이라 ←/→ 는 쓰지 않는다
                held.add(event.key);
                if (!keyFrame) {
                    keyLast = performance.now();
                    keyFrame = requestAnimationFrame(keyLoop);
                }
            } else if (["ArrowDown", "PageDown", "ArrowUp", "PageUp"].includes(event.key)) {
                event.preventDefault();
                if (event.repeat || rig.isTraveling) return;
                stepStop(event.key === "ArrowDown" || event.key === "PageDown" ? 1 : -1);
            }
        };
        const onKeyUp = (event: KeyboardEvent) => {
            held.delete(event.key);
        };
        const onBlur = () => held.clear();
        // 커서가 창 밖으로 나가면(relatedTarget 이 없음) 호버를 푼다.
        const onMouseOut = (event: MouseEvent) => {
            if (!event.relatedTarget) setHoverKey((prev) => (prev === null ? prev : null));
        };

        window.addEventListener("pointerdown", onPointerDown, true);
        window.addEventListener("click", onClick, true);
        window.addEventListener("mousemove", onMouseMove, true);
        window.addEventListener("mouseout", onMouseOut);
        window.addEventListener("wheel", onWheel, {capture: true, passive: true});
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", onBlur);

        return () => {
            window.removeEventListener("pointerdown", onPointerDown, true);
            window.removeEventListener("click", onClick, true);
            window.removeEventListener("mousemove", onMouseMove, true);
            window.removeEventListener("mouseout", onMouseOut);
            window.removeEventListener("wheel", onWheel, true);
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            window.removeEventListener("blur", onBlur);
            cancelAnimationFrame(keyFrame);
            canvas.style.cursor = "default";
        };
    }, [enabled, canvasRef, cameraRef, controlsRef, sceneRef, rigRef, selectProject, stepProject, stepStop, leaveProject]);

    return {hoverKey};
}
