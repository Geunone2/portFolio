import {useEffect, useId, useRef, useState} from "react";

const MODEL_URL = "https://sketchfab.com/3d-models/richards-art-gallery-audio-tour-0e3e19faa6474fd5974e6a7ed1b221d8";
const AUTHOR_URL = "https://sketchfab.com/shinymagic";
const LICENSE_URL = "http://creativecommons.org/licenses/by/4.0/";

/**
 * Credits 버튼과 창 (3D 모델 CC-BY-4.0 저작자 표기: 항상 접근 가능해야 한다)
 *
 * 데스크톱은 왼쪽 아래, 모바일은 메뉴의 오른쪽(오른쪽 위)에 있다. 창은 `role="dialog"` 이고
 * 열면 초점이 닫기 버튼으로 가고, Esc 나 닫기로 닫으면 초점이 Credits 버튼으로 돌아온다.
 * (Esc 를 정류장 입력이 "프로젝트 나가기"로 처리하지 않도록 열려 있는 동안은 대화상자가 DOM 에 있다.)
 */
export default function Credits() {
    const [open, setOpen] = useState(false);
    const dialogId = useId();
    const buttonRef = useRef<HTMLButtonElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        closeRef.current?.focus({preventScroll: true});
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setOpen(false);
            buttonRef.current?.focus({preventScroll: true});
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open]);

    const close = () => {
        setOpen(false);
        buttonRef.current?.focus({preventScroll: true});
    };

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-controls={open ? dialogId : undefined}
                className="fixed bottom-6 left-6 z-20 font-display text-xs font-semibold text-cream-50/65 underline-offset-4 hover:text-cream-50 hover:underline
                    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream-50
                    mobile:text-ink-900 mobile:hover:text-ink-900/65 mobile:bottom-auto mobile:left-auto mobile:right-4 mobile:top-4 mobile:flex mobile:h-9 mobile:items-center"
            >
                Credits
            </button>

            {open && (
                <div
                    id={dialogId}
                    role="dialog"
                    aria-label="크레딧"
                    className="fixed bottom-14 left-6 z-30 w-[22rem] rounded-card bg-cream-50 p-5 text-left text-sm leading-relaxed text-ink-900 shadow-card
                        mobile:bottom-auto mobile:left-4 mobile:right-4 mobile:top-[6.5rem] mobile:w-auto"
                >
                    <p className="font-display font-semibold">3D Model Credit</p>
                    <p className="mt-2">
                        This work is based on{" "}
                        <a className="underline" href={MODEL_URL} target="_blank" rel="noopener noreferrer">
                            "Richard's Art Gallery - Audio Tour"
                        </a>{" "}
                        by{" "}
                        <a className="underline" href={AUTHOR_URL} target="_blank" rel="noopener noreferrer">
                            shinymagic
                        </a>{" "}
                        licensed under{" "}
                        <a className="underline" href={LICENSE_URL} target="_blank" rel="noopener noreferrer">
                            CC-BY-4.0
                        </a>
                        .
                    </p>
                    <p className="mt-2 text-ink-500">원본에서 일부 오브젝트를 제거하고 액자 텍스처를 교체했습니다.</p>
                    <button
                        ref={closeRef}
                        type="button"
                        onClick={close}
                        className="mt-3 rounded-full bg-ink-900 px-4 py-1.5 text-xs font-medium text-cream-50 hover:bg-ink-800
                            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                        닫기
                    </button>
                </div>
            )}
        </>
    );
}
