import WebGL from "three/addons/capabilities/WebGL.js";

/**
 * 이 브라우저에서 3D 장면(WebGL 2)을 그릴 수 있는지.
 * three 가 WebGL 2 만 지원하므로 그 컨텍스트를 만들 수 있는지로 판단한다. 못 만들면 3D 없이 보는 요약 화면을 보여준다.
 */
export function isWebGLAvailable(): boolean {
    return WebGL.isWebGL2Available();
}
