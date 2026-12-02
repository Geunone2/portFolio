import {useEffect, useRef, useState} from "react";
import type {LoadingState} from "../../types";

type Phase = "idle" | "sign" | "lights";

/** 표지가 OPEN 으로 바뀌는 시간 / 조명이 켜지는 시간(ms). 입구 이동 카메라(1.5초)보다 먼저 끝나야 한다. */
const SIGN_MS = 450;
const LIGHTS_MS = 1300;
const REDUCED_SIGN_MS = 150;
const REDUCED_LIGHTS_MS = 600;

/**
 * 로딩 화면
 *
 * 불이 꺼진 전시관에서 시작한다. 어두운 홀 위에 명판이 걸려 있고, 명판에는 "CLOSED" 표지와 불러오는 진행이 보인다.
 * 준비가 끝나 "들어가기"를 누르면
 *   ① 표지가 OPEN 으로 켜지고(0.45초) → ② 명판이 사라지면서 어둠이 깜박임 없이 서서히 걷혀 실제 3D 홀이 밝아진다(1.3초).
 * 어둠 막은 3D 씬 위에 덮은 반투명 막이라 준비가 끝나면 어두운 홀의 윤곽이 희미하게 보인다.
 * 조명이 켜지기 시작하는 순간 onEnter 를 불러 카메라가 함께 움직인다. 화면은 App 이 입장 연출(1.5초)이 끝나면 치운다.
 * - 움직임 줄이기 설정에서는 더 짧게(0.6초) 밝아진다.
 * - 불러오기에 실패하면 안내와 "다시 시도"(페이지를 다시 불러옴)를 보여준다.
 * - 상태 문구는 aria-live, 진행 바는 progressbar 역할, 조명 장식은 aria-hidden.
 * 팔레트는 씬 배경(ink-900)과 같고, 버튼은 accent 배경 + ink-900 글자(대비 6.3)다.
 */
export default function LoadingScreen({progress, isComplete, error = false, onEnter}: LoadingState) {
    const [phase, setPhase] = useState<Phase>("idle");
    const enterRef = useRef<HTMLButtonElement>(null);
    const darknessRef = useRef<HTMLDivElement>(null);
    const timersRef = useRef<number[]>([]);
    const percent = Math.round(Math.min(Math.max(progress, 0), 100));
    const ready = isComplete && !error;
    const entering = phase !== "idle";
    const open = entering; // 표지: 들어가기를 누르면 OPEN
    const lit = phase === "lights"; // 조명이 켜지는 구간(명판이 사라진다)

    useEffect(() => {
        const timers = timersRef.current;
        return () => timers.forEach((id) => window.clearTimeout(id));
    }, []);
    // 준비가 끝나면 키보드로 바로 들어갈 수 있게 버튼에 초점을 준다.
    useEffect(() => {
        if (ready) enterRef.current?.focus({preventScroll: true});
    }, [ready]);

    const enter = () => {
        if (entering) return;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const signMs = reduce ? REDUCED_SIGN_MS : SIGN_MS;
        const lightsMs = reduce ? REDUCED_LIGHTS_MS : LIGHTS_MS;
        setPhase("sign");
        const later = (ms: number, task: () => void) => timersRef.current.push(window.setTimeout(task, ms));
        later(signMs, () => {
            setPhase("lights");
            onEnter();
            darknessRef.current?.animate([{opacity: 1}, {opacity: 0}], {
                duration: lightsMs,
                easing: "ease-in-out",
                fill: "forwards",
            });
        });
    };

    return (
        <section aria-label="불러오기" className={`fixed inset-0 z-50 overflow-hidden ${entering ? "pointer-events-none" : ""}`}>
            {/* 씬이 아직 그려지지 않았을 때를 위한 바닥 막: 준비가 끝나면 걷혀서 어두운 홀이 희미하게 보인다 */}
            <div
                aria-hidden="true"
                className="absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none"
                style={{backgroundColor: "#0a0705", opacity: ready || entering ? 0 : 1}}
            />

            {/* 어둠: 조명이 꺼진 전시관. 가운데(명판)가 조금 더 비친다. 켜질 때 서서히 걷힌다. */}
            <div
                ref={darknessRef}
                aria-hidden="true"
                className="absolute inset-0"
                style={{background: "radial-gradient(ellipse at 50% 48%, rgba(14,10,6,0.78) 0%, rgba(8,5,3,0.96) 78%)"}}
            />

            {/* 명판: 불이 켜지기 시작하면 사라진다 */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
                <div
                    className={`pointer-events-auto relative w-full max-w-md rounded-2xl bg-ink-900/90 px-10 py-10 text-center text-cream-50 ring-1 ring-accent/40
                        transition duration-300 motion-reduce:transition-none mobile:px-6 mobile:py-8 ${
                        lit ? "scale-95 opacity-0" : "scale-100 opacity-100"
                    }`}
                    style={{boxShadow: "0 30px 80px -20px rgba(0,0,0,0.85), inset 0 0 0 4px rgba(31,24,16,0.9), inset 0 0 0 5px rgba(200,145,63,0.22)"}}
                >
                    {/* 운영 표지: 들어가기를 누르면 CLOSED 에서 OPEN 으로 켜진다 */}
                    <p
                        aria-hidden="true"
                        className={`absolute -top-3.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-1 font-display text-xs font-semibold
                            tracking-[0.25em] ring-1 transition-colors duration-300 motion-reduce:transition-none ${
                            open ? "bg-ink-900 text-accent ring-accent" : "bg-ink-900 text-cream-50/55 ring-cream-50/25"
                        }`}
                        style={{boxShadow: open ? "0 0 1.2rem rgba(200,145,63,0.55)" : "none"}}
                    >
                        <span
                            className="h-2 w-2 rounded-full transition-colors duration-300 motion-reduce:transition-none"
                            style={{backgroundColor: open ? "#e6bd72" : "#6d6255", boxShadow: open ? "0 0 0.6rem 0.1rem rgba(230,189,114,0.9)" : "none"}}
                        />
                        {open ? "OPEN" : "CLOSED"}
                    </p>

                    {/* 제목 한 줄: "박근원"은 Cormorant 에 글리프가 없어 Noto Serif KR 로, "Portfolio"는 Cormorant 로 그려진다 */}
                    <h1 className="font-display text-4xl font-semibold tracking-tight mobile:text-3xl">박근원의 Portfolio</h1>

                    <div className="mt-10 mobile:mt-8">
                        {error ? (
                            <div role="alert">
                                <p className="font-medium">3D 화면을 불러오지 못했습니다</p>
                                <p className="mt-2 text-sm leading-relaxed text-cream-50/70">
                                    네트워크 상태를 확인한 뒤 다시 시도해 주세요.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-baseline justify-between gap-4 text-sm">
                                    <p aria-live="polite" className="text-cream-50/80">
                                        {ready ? "전시 준비가 끝났습니다" : "전시관을 준비하는 중입니다"}
                                    </p>
                                    <span className="tabular-nums text-cream-50">{percent}%</span>
                                </div>
                                <div
                                    role="progressbar"
                                    aria-label="3D 갤러리 불러오기"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={percent}
                                    className="mt-3 h-1 overflow-hidden rounded-full bg-cream-50/15"
                                >
                                    <div
                                        className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out motion-reduce:transition-none"
                                        style={{width: `${percent}%`}}
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    {/* 버튼 자리는 미리 잡아 둬서 완료 때 화면이 밀리지 않는다 */}
                    <div className="mt-8 flex min-h-12 flex-col items-center justify-center gap-4">
                        {error ? (
                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="rounded-full bg-accent px-7 py-3 text-sm font-semibold text-ink-900 transition hover:brightness-110
                                    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream-50"
                            >
                                다시 시도
                            </button>
                        ) : (
                            <button
                                ref={enterRef}
                                type="button"
                                onClick={enter}
                                disabled={!ready}
                                tabIndex={ready ? 0 : -1}
                                aria-hidden={!ready}
                                className={`rounded-full bg-accent px-8 py-3 text-base font-semibold text-ink-900 transition duration-500 hover:brightness-110
                                    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream-50 motion-reduce:transition-none ${
                                    ready ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
                                }`}
                            >
                                들어가기
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
