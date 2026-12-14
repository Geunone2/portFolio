# 박근원 Portfolio

3D 전시관을 걸어 다니며 보는 프론트엔드 개발자 포트폴리오입니다. 스크롤·키보드·드래그로 정류장(Home → About → Works → Contact)을 이동하고, Works 에서는 액자를 눌러 프로젝트 카드를 확인합니다. 3D(WebGL)를 쓸 수 없는 브라우저에서는 같은 내용을 한 화면으로 요약해 보여줍니다.

**배포 주소:** https://portfolio-parkgeunwons-projects.vercel.app/

## 기술 스택

- React 19, TypeScript, Vite 7
- Three.js (씬·모델 로드·카메라 컨트롤), GSAP (카메라 이동)
- Tailwind CSS v4 (`tailwind.config.ts` 를 `@config` 로 연결)
- 패키지 매니저: pnpm (Node.js 20.19 이상 또는 22.12 이상, Vite 7 요구사항)

## 시작하기

```bash
pnpm install
pnpm dev        # 개발 서버
pnpm build      # 타입 검사(tsc -b) + 운영 빌드
pnpm preview    # 운영 빌드 미리보기
pnpm lint       # ESLint
```

## 화면 흐름

1. **로딩 화면**: 모델(`scene.bin` 은 바이트, 텍스처는 개수 단위)을 받는 진행률을 보여주고, 준비되면 "들어가기"로 입장합니다. 불러오기에 실패하면 "다시 시도"를 보여줍니다.
2. **정류장 이동**: 시작 → About → 입구 → 가운데 → 길목 끝 → 끝(Contact) 순서로 한 칸씩 이동합니다. 가운데·입구·길목 끝에서 액자를 누르면 그 프로젝트 정면으로 이동하고, `Esc`·뒤로가기·스크롤로 들어왔던 정류장으로 돌아옵니다. 메뉴의 Works 는 입구로 가고, 화면이 좁거나 세로이면(가로 시야가 좁아 입구에서는 액자가 거의 안 보임) 가운데로 가서 안내 문구와 함께 좌우로 드래그해 둘러보게 합니다.
3. **카드**: About 카드, 프로젝트 카드(이전/다음), Contact 는 금색 액자 안쪽에 직접 쓰는 글씨입니다. 화면이 좁거나 세로이면 카드를 아래 시트로 깝니다.
4. **3D 불가**: WebGL 2 를 만들 수 없거나 갤러리를 시작하다 실패하면(렌더러 생성 예외) 요약 화면을 보여줍니다. 그래픽 컨텍스트가 끊기면(`webglcontextlost`) 안내와 "새로고침" 버튼을 보여주고, 복구되면 안내를 숨깁니다. (모델 로드 실패는 로딩 화면의 "다시 시도")

| 입력 | 동작 |
|---|---|
| 휠, `↑` `↓`, `PageUp` `PageDown` | 정류장 이동 |
| `←` `→`, 드래그, 가로 휠 | 제자리 둘러보기 (시점이 고정된 About·Contact 에서는 무시) |
| 프로젝트 화면에서 `←` `→` | 이전/다음 프로젝트 |
| 액자 클릭 | 프로젝트 보기 |
| `Esc`, 브라우저 뒤로가기 | 프로젝트에서 나가기 |

## 폴더 구조

```
src/
├─ App.tsx              WebGL 가능 여부에 따라 3D 갤러리(Gallery) 또는 요약 화면을 선택
├─ camera/              정류장 정의(stops), 카메라 장치(cameraRig), 화면 크기별 도착 구도
│                       (stopComposition, projectComposition), 이동 연출·시간(travel, cameraTravel),
│                       액자 선택(framePicking), Contact 글씨 자리(endRect)
├─ components/ui/       메뉴·Home·안내·Credits·로딩·카드(About, 프로젝트)·Contact 액자·요약 화면
├─ data/                화면에 보이는 문구와 메뉴·정류장 대응
├─ hooks/               useSceneSetup(씬), useStops(정류장 상태), useStopInput(입력), 카드용 훅
├─ load/                모델 로드와 진행률, 텍스처 매핑, 액자 이미지 교체
├─ utils/               씬 초기화, 레이캐스트, 화면 배율(uiScale), WebGL 판별
└─ types/               씬·로더 타입
public/assets/          scene.gltf + scene.bin(meshopt 압축), textures/, fonts/, license.txt
scripts/subset-fonts.py 웹폰트를 필요한 글자만 남겨 줄이는 스크립트(사용법은 파일 머리 주석)
```

## 내용 고치기

| 바꾸려는 것 | 파일 |
|---|---|
| 이름, 한 줄 소개, 자기소개, 이력서 PDF 주소 | `src/data/about.ts` |
| 이력서 PDF 파일(About 카드·요약 화면의 다운로드 버튼) | `public/assets/박근원 이력서.pdf` (같은 이름으로 덮어쓰기). 받을 때 이름은 `vercel.json` 의 `Content-Disposition` 이 정한다(한글 이름을 헤더에 그대로 쓰면 아이폰에서 깨져서). 파일 이름을 바꾸면 그 값도 같이 고친다 |
| 프로젝트 3개의 기간·팀·요약·작업·기술 스택·링크(포트폴리오·GitHub·서비스) | `src/data/works.ts` |
| 연락처(Email, GitHub) | `src/data/contactLinks.ts` |
| 직무, Home 문구, 안내 문구 | `src/data/siteCopy.ts` |
| 액자에 걸리는 이미지 | `src/load/frameImages.ts` |

문구를 고쳐 새 한글 글자가 생기면(KS X 1001 에 없는 글자) `scripts/subset-fonts.py` 로 웹폰트를 다시 만듭니다.

## 3D 모델 출처

이 프로젝트의 전시관은 shinymagic 의 "Richard's Art Gallery - Audio Tour"(https://sketchfab.com/3d-models/richards-art-gallery-audio-tour-0e3e19faa6474fd5974e6a7ed1b221d8)를 바탕으로 하며 [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) 으로 이용합니다. 화면의 Credits 버튼과 `public/assets/license.txt` 에 같은 내용을 밝혀 두었습니다. 웹폰트는 SIL Open Font License 입니다. (`public/assets/fonts/OFL-*.txt`)

## 협업 규칙

- 브랜치: `main`(운영), `develop`(개발). 작업은 이슈마다 `#<이슈번호>-<타입>-<이름>` 브랜치에서 하고 PR 로 `develop` 에 합칩니다.
- 커밋·PR 제목: `#<이슈번호> <타입>(<범위>): <제목>` (`.gitmessage.txt` 참고)
- 이슈·PR 양식: `.github/` 아래 템플릿
