import {useEffect, useRef, useState} from "react";
import * as THREE from "three";
import initialSetup, {resizeRendererToDisplaySize} from "../utils/sceneSetup";
import createOrbitControls from "../camera/OrbitControlsSetup";
import setupAnimations from "../load/AnimationLoader";
import {loadGLTFModel} from "../load/GLTFLoader";
import type {AnimationSetup, UseSceneSetupResult} from "../types";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {getDeviceType, DEVICE_FOV} from "../data/breakPoints";  // ← 추가

export function useSceneSetup(): UseSceneSetupResult {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);

    const [loadingProgress, setLoadingProgress] = useState(0);
    const [isLoadingComplete, setIsLoadingComplete] = useState(false);

    useEffect(() => {
        const canvas = document.getElementById("c") as HTMLCanvasElement;
        if (!canvas) return;

        canvasRef.current = canvas;

        // 개발 모드(StrictMode)에서는 효과가 마운트 → 정리 → 재마운트로 두 번 실행된다.
        // 정리된 실행이 시작한 모델 로드가 뒤늦게 끝나도 루프를 시작하거나 상태를 바꾸지 않도록 cancelled 로 막고,
        // 루프 id 는 이 실행 안의 변수로 두어 정리가 항상 자기 루프를 멈추게 한다.
        let cancelled = false;
        let animationId: number | null = null;

        const {scene, camera, renderer} = initialSetup(canvas);
        const controls = createOrbitControls(camera, renderer.domElement);

        cameraRef.current = camera;
        controlsRef.current = controls;
        sceneRef.current = scene;

        // 초기 FOV 설정 (추가)
        const updateCameraFOV = () => {
            if (!cameraRef.current) return;

            const deviceType = getDeviceType(window.innerWidth);
            const fov = DEVICE_FOV[deviceType];

            cameraRef.current.fov = fov;
            cameraRef.current.updateProjectionMatrix();
        };

        updateCameraFOV();

        loadGLTFModel("/assets/scene.gltf", (progress) => {
            if (!cancelled) setLoadingProgress(progress);
        })
            .then(({model, animations}) => {
                if (cancelled) return;
                scene.add(model);
                setIsLoadingComplete(true);

                const animationSetup: AnimationSetup | null = setupAnimations(model, animations);
                const clock = new THREE.Clock();

                function animate() {
                    animationId = requestAnimationFrame(animate);

                    const delta = clock.getDelta();
                    if (animationSetup) {
                        animationSetup.mixer.update(delta);
                    }

                    resizeRendererToDisplaySize(renderer, camera);
                    renderer.render(scene, camera);
                }

                animate();
            })
            .catch((error) => {
                if (!cancelled) console.error("모델 로드 실패:", error);
            });

        // 리사이즈 핸들러 (FOV 업데이트 추가)
        function handleResize() {
            if (!cameraRef.current) return;

            const camera = cameraRef.current as THREE.PerspectiveCamera;

            // FOV 업데이트 (추가)
            const deviceType = getDeviceType(window.innerWidth);
            const fov = DEVICE_FOV[deviceType];
            camera.fov = fov;

            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        }

        window.addEventListener('resize', handleResize);

        // 클린업
        return () => {
            cancelled = true;
            window.removeEventListener('resize', handleResize);
            if (animationId !== null) {
                cancelAnimationFrame(animationId);
            }
            controls.dispose();
            renderer.dispose();
        };
    }, []);

    return {
        canvasRef,
        cameraRef,
        controlsRef,
        sceneRef,
        loadingProgress,
        isLoadingComplete
    };
}