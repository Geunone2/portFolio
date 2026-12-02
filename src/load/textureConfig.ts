/**
 * 로더가 이름·userData 를 바꾸고 텍스처를 덮어쓰는 메시 매핑.
 * 프로젝트 액자(CAVAC · RE:BOOT · NextFrame)와 Contact 빈 액자는 frameImages.ts 가 따로 처리한다.
 * 그 밖의 액자(Skills, LowPoly, 장식 액자 등)는 glTF 에 구워진 원래 그림을 그대로 쓴다.
 */
export const TEXTURE_MAPPING = {
    "Object004_holly_manual_bake_0": {
        texturePath: '/assets/textures/Me.jpeg',
        newName: "Me",
        type: "intro",
        needsClone: true,
    },
} as const;

export type TextureMappingKey = keyof typeof TEXTURE_MAPPING;
