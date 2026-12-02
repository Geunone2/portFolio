import * as THREE from "three";
import type {GLTF, GLTFLoader} from "three/addons/loaders/GLTFLoader.js";

/**
 * 모델 불러오기 진행률 (0..100).
 *
 * `GLTFLoader.load` 의 onProgress 는 작은 `.gltf`(JSON) 하나만 알려 주고, 용량 대부분인 `scene.bin` 과 텍스처는 보고하지 않는다.
 * (과거 #20: 서버가 압축해서 보내면 `Content-Length` 가 실제 받는 바이트와 달라 `xhr.total` 로는 100% 를 넘거나 되돌아갔다.)
 * 그래서 구간을 나눠 각자 믿을 수 있는 단위로 센다.
 *
 *   scene.bin   바이트 단위, 45%  (총량은 glTF 의 `buffers[].byteLength`, 압축 인코딩과 무관한 실제 크기)
 *   텍스처      개수 단위,   50%  (`LoadingManager` 가 끝난 이미지 수)
 *   마무리      5%              (텍스처 덮어쓰기, 액자 이미지 적용)
 *
 * 값은 단조 증가이고, 정수 퍼센트가 바뀔 때만 알린다. 끝나면 `finish()` 가 100 을 알린다.
 */
const WEIGHT_BUFFERS = 45;
const WEIGHT_IMAGES = 50;
const WEIGHT_POST = 5;

export interface LoadProgress {
    manager: THREE.LoadingManager;
    /** 직접 받아 blob URL 로 끼워 넣을 버퍼의 주소. 매니저가 이 항목은 이미지로 세지 않게 한다 */
    registerBufferUrl: (url: string) => void;
    /** 버퍼(scene.bin)를 받은 바이트. total 은 glTF 에 적힌 byteLength 합 */
    buffers: (received: number, total: number) => void;
    /** 마무리 단계의 진행 (0..1) */
    post: (fraction: number) => void;
    /** 100% 를 알린다 */
    finish: () => void;
}

export function createLoadProgress(onProgress?: (progress: number) => void): LoadProgress {
    const manager = new THREE.LoadingManager();
    let buffersFraction = 0;
    let imagesFraction = 0;
    let postFraction = 0;
    let last = 0;

    const emit = () => {
        const value = Math.min(WEIGHT_BUFFERS * buffersFraction + WEIGHT_IMAGES * imagesFraction + WEIGHT_POST * postFraction, 100);
        // 단조 증가, 정수 퍼센트가 바뀔 때만 알린다 (바이트 조각마다 화면을 다시 그리지 않도록)
        if (Math.floor(value) > Math.floor(last)) {
            last = value;
            onProgress?.(Math.floor(value));
        } else if (value > last) {
            last = value;
        }
    };

    // 매니저가 보는 항목은 버퍼(blob) 하나 이상과 이미지들이다. 이미지는 버퍼가 아닌 항목으로 센다.
    const bufferUrls = new Set<string>();
    let doneImages = 0;
    manager.onProgress = (url, _loaded, total) => {
        if (!bufferUrls.has(url)) doneImages++;
        const totalImages = total - bufferUrls.size;
        imagesFraction = totalImages > 0 ? Math.min(doneImages / totalImages, 1) : 0;
        emit();
    };

    return {
        manager,
        registerBufferUrl: (url) => void bufferUrls.add(url),
        buffers: (received, total) => {
            buffersFraction = total > 0 ? Math.min(received / total, 1) : 0;
            emit();
        },
        post: (fraction) => {
            postFraction = Math.min(Math.max(fraction, 0), 1);
            emit();
        },
        finish: () => {
            buffersFraction = imagesFraction = postFraction = 1;
            last = 100;
            onProgress?.(100);
        },
    };
}

interface BufferDef {
    uri?: string;
    byteLength: number;
}

/** 스트림으로 받으면서 받은 바이트를 알린다. 응답이 압축돼 있어도 reader 는 풀린 바이트를 주므로 byteLength 와 같은 단위다. */
async function fetchBlob(url: string, signal: AbortSignal | undefined, onBytes: (bytes: number) => void): Promise<Blob> {
    const response = await fetch(url, {signal});
    if (!response.ok) throw new Error(`${url} 요청 실패 (${response.status})`);
    if (!response.body) {
        const blob = await response.blob();
        onBytes(blob.size);
        return blob;
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        chunks.push(value as Uint8Array<ArrayBuffer>);
        onBytes(value.byteLength);
    }
    return new Blob(chunks);
}

/**
 * `.gltf` 를 불러와 파싱한다. `GLTFLoader.load` 와 달리 버퍼(`scene.bin`)를 먼저 직접 받아 바이트 진행률을 알리고,
 * 파싱은 그 버퍼를 blob URL 로 바꿔 끼워 넣어 한 번만 받는다. 이미지는 평소처럼 파싱 중에 `loader` 가 받는다.
 * `loader` 는 `progress.manager` 로 만든 것이어야 한다. `signal` 이 중단되면 받던 요청도 멈춘다.
 */
export async function loadGLTFWithProgress(
    loader: GLTFLoader,
    modelPath: string,
    progress: LoadProgress,
    signal?: AbortSignal,
): Promise<GLTF> {
    const response = await fetch(modelPath, {signal});
    if (!response.ok) throw new Error(`${modelPath} 요청 실패 (${response.status})`);
    const text = await response.text();
    const json = JSON.parse(text) as {buffers?: BufferDef[]};

    const basePath = THREE.LoaderUtils.extractUrlBase(modelPath);
    const buffers = (json.buffers ?? []).filter((buffer): buffer is BufferDef & {uri: string} => !!buffer.uri && !buffer.uri.startsWith("data:"));
    const total = buffers.reduce((sum, buffer) => sum + buffer.byteLength, 0);
    let received = 0;

    // 버퍼를 병렬로 받는다. 같은 주소는 GLTFLoader 가 요청할 때 만드는 주소(basePath + uri)와 같은 키로 맞춘다.
    const blobUrls = new Map<string, string>();
    try {
        await Promise.all(
            buffers.map(async (buffer) => {
                const blob = await fetchBlob(THREE.LoaderUtils.resolveURL(buffer.uri, basePath), signal, (bytes) => {
                    received += bytes;
                    progress.buffers(received, total);
                });
                const blobUrl = URL.createObjectURL(blob);
                blobUrls.set(THREE.LoaderUtils.resolveURL(buffer.uri, basePath), blobUrl);
            }),
        );
        progress.buffers(total, total);

        for (const blobUrl of blobUrls.values()) progress.registerBufferUrl(blobUrl);
        progress.manager.setURLModifier((url) => blobUrls.get(url) ?? url);

        return await new Promise<GLTF>((resolve, reject) => loader.parse(text, basePath, resolve, reject));
    } finally {
        progress.manager.setURLModifier(undefined);
        for (const blobUrl of blobUrls.values()) URL.revokeObjectURL(blobUrl);
    }
}
