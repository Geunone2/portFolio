import * as THREE from 'three';

export function getMousePosition(
    event: MouseEvent,
    canvas: HTMLCanvasElement
): THREE.Vector2 {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    return new THREE.Vector2(x, y);
}

export function getIntersectedObjects(
    raycaster: THREE.Raycaster,
    mouse: THREE.Vector2,
    camera: THREE.Camera,
    objects: THREE.Object3D[]
): THREE.Intersection[] {
    raycaster.setFromCamera(mouse, camera);
    return raycaster.intersectObjects(objects, true);
}
