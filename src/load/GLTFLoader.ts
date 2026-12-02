import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {TEXTURE_MAPPING, type TextureMappingKey} from "./textureConfig.ts";
import type {ModelLoadResult} from "../types";
import {loadHighQualityTexture} from "../utils/loadHightQualityTexture.ts";
import {applyEmptyFrames, applyFrameImages} from "./frameImages.ts";
import {createLoadProgress, loadGLTFWithProgress} from "./loadWithProgress.ts";

/**
 * 씬 모델을 불러온다. onProgress 는 0..100 단조 증가 값이고, 끝나면 100 을 알린다. (구간과 단위는 loadWithProgress.ts)
 * signal 이 중단되면 받던 요청을 멈추고 거부한다.
 */
export async function loadGLTFModel(
    modelPath: string,
    onProgress?: (progress: number) => void,
    signal?: AbortSignal)
    : Promise<ModelLoadResult> {
    const progress = createLoadProgress(onProgress);
    const loader = new GLTFLoader(progress.manager);
    // scene.gltf 의 지오메트리는 EXT_meshopt_compression 으로 압축돼 있다(23MB → 6.6MB). 텍스처는 EXT_texture_webp (GLTFLoader 기본 지원).
    loader.setMeshoptDecoder(MeshoptDecoder);
    const textureLoader = new THREE.TextureLoader();

    const gltf = await loadGLTFWithProgress(loader, modelPath, progress, signal);
    const model = gltf.scene;

    const textureLoadPromises: Promise<void>[] = [];
    const meshesWithTextures: Array<{
        mesh: THREE.Mesh;
        material: THREE.MeshStandardMaterial;
        texture: THREE.Texture;
    }> = [];

    model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
            if (child.name.startsWith('Circle001')) {
                child.removeFromParent();
                return;
            }

            const config = TEXTURE_MAPPING[child.name as TextureMappingKey];

            if (config) {
                if (config.texturePath) {
                    const material = config.needsClone
                        ? (child.material as THREE.MeshStandardMaterial).clone()
                        : (child.material as THREE.MeshStandardMaterial);

                    const texturePromise = loadHighQualityTexture(textureLoader, config.texturePath)
                        .then((newTexture) => {
                            meshesWithTextures.push({
                                mesh: child,
                                material,
                                texture: newTexture
                            });
                        });

                    textureLoadPromises.push(texturePromise);
                }

                child.name = config.newName;
                child.userData.clickable = true;
                child.userData.type = config.type;
                child.userData.id = config.newName;
            }
        }
    });

    try {
        let loadedCount = 0;
        const totalTextures = textureLoadPromises.length;

        await Promise.all(
            textureLoadPromises.map(async (promise) => {
                await promise;
                loadedCount++;
                // 마무리 구간(5%)의 앞 절반
                progress.post((loadedCount / totalTextures) * 0.5);
            })
        );

        meshesWithTextures.forEach(({mesh, material, texture}) => {
            material.map = texture;
            material.needsUpdate = true;

            const config = Object.values(TEXTURE_MAPPING).find(
                cfg => cfg.newName === mesh.name
            );

            if (config?.needsClone) {
                mesh.material = material;
            }
        });
        progress.post(0.5);

        // 프로젝트 액자 이미지와 Contact 빈 액자. 실패해도 씬은 보여준다(원래 그림이 그대로 남는다).
        await Promise.all([
            applyFrameImages(model).catch((error) => console.error("액자 이미지 교체 실패", error)),
            applyEmptyFrames(model).catch((error) => console.error("빈 액자 교체 실패", error)),
        ]);
    } catch (error) {
        console.error('❌ Texture loading failed:', error);
        throw error;
    }

    progress.finish();
    return {
        model,
        animations: gltf.animations,
    };
}
