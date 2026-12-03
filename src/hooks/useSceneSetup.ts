import {useEffect, useRef, useState} from "react";
import * as THREE from "three";
import initialSetup, {resizeRendererToDisplaySize} from "../utils/sceneSetup";
import createOrbitControls from "../camera/OrbitControlsSetup";
import setupAnimations from "../load/AnimationLoader";
import {loadGLTFModel} from "../load/GLTFLoader";
import type {AnimationSetup, UseSceneSetupResult} from "../types";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";

export function useSceneSetup(): UseSceneSetupResult {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);

    const [loadingProgress, setLoadingProgress] = useState(0);
    const [isLoadingComplete, setIsLoadingComplete] = useState(false);
    const [hasLoadError, setHasLoadError] = useState(false);
    const [isContextLost, setIsContextLost] = useState(false);

    useEffect(() => {
        const canvas = document.getElementById("c") as HTMLCanvasElement;
        if (!canvas) return;

        canvasRef.current = canvas;

        // 개발 모드(StrictMode)에서는 효과가 마운트 → 정리 → 재마운트로 두 번 실행된다.
        // 정리된 실행이 시작한 모델 로드가 뒤늦게 끝나도 루프를 시작하거나 상태를 바꾸지 않도록 cancelled 로 막고,
        // 루프 id 는 이 실행 안의 변수로 두어 정리가 항상 자기 루프를 멈추게 한다.
        let cancelled = false;
        let animationId: number | null = null;
        // 정리되면 받던 요청도 멈춘다 (개발 모드에서 정리된 첫 실행이 scene.bin 을 끝까지 받지 않도록)
        const abort = new AbortController();

        const {scene, camera, renderer} = initialSetup(canvas);
        const controls = createOrbitControls(camera, renderer.domElement);

        cameraRef.current = camera;
        controlsRef.current = controls;
        sceneRef.current = scene;

        // 그래픽 컨텍스트가 끊기면(모바일의 백그라운드 전환·메모리 부족 등) 안내를 보여주고, 복구되면 숨긴다.
        // 복구 자체는 three 가 한다. preventDefault 를 해야 브라우저가 컨텍스트를 되살려 준다.
        const handleContextLost = (event: Event) => {
            event.preventDefault();
            setIsContextLost(true);
        };
        const handleContextRestored = () => setIsContextLost(false);
        canvas.addEventListener("webglcontextlost", handleContextLost);
        canvas.addEventListener("webglcontextrestored", handleContextRestored);

        loadGLTFModel("/assets/scene.gltf", (progress) => {
            if (!cancelled) setLoadingProgress(progress);
        }, abort.signal)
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
                if (cancelled) return;
                console.error("모델 로드 실패:", error);
                setHasLoadError(true);
            });

        // 리사이즈 핸들러. 시야각은 건드리지 않는다(정류장마다 카메라 장치가 정한다).
        function handleResize() {
            if (!cameraRef.current) return;

            const camera = cameraRef.current as THREE.PerspectiveCamera;

            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        }

        window.addEventListener('resize', handleResize);

        // 클린업
        return () => {
            cancelled = true;
            abort.abort();
            window.removeEventListener('resize', handleResize);
            canvas.removeEventListener("webglcontextlost", handleContextLost);
            canvas.removeEventListener("webglcontextrestored", handleContextRestored);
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
        isLoadingComplete,
        hasLoadError,
        isContextLost
    };
}