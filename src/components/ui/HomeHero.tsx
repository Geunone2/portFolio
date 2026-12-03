import {useEffect, useState} from "react";
import type {Stop, Waypoint} from "../../camera/stops.ts";
import {worksWaypoint} from "../../data/navigation.ts";
import {HOME_GREETING, HOME_TAGLINE_LINES, ROLE} from "../../data/siteCopy.ts";

interface HomeHeroProps {
    stop: Stop;
    /** 카메라가 도착한 상태인지. 도착한 뒤에 떠오른다. */
    settled: boolean;
    /** 모바일/세로 화면: 글자를 아래쪽에 놓고 아래에서 위로 어두워지는 그라데이션을 쓴다 */
    stacked: boolean;
    onGoTo: (waypoint: Waypoint) => void;
}

const BUTTON_FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream-50";

/**
 * Home 소개 (시작 정류장에 도착한 뒤 떠오른다)
 *
 * 장면을 가리지 않도록 카드 없이 배경 그라데이션 위에 글자만 놓는다. 인사말, 큰 제목(한 줄 소개 겸용), 직무,
 * 그리고 About / Works / Contact 이동 버튼. 안 보이는 동안에는 버튼이 초점·클릭을 받지 않는다.
 */
export default function HomeHero({stop, settled, stacked, onGoTo}: HomeHeroProps) {
    // 처음 그린 다음 프레임에 true 가 되어, 입장 직후 투명에서 떠오르게 한다.
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        const id = requestAnimationFrame(() => setMounted(true));
        return () => cancelAnimationFrame(id);
    }, []);
    const visible = stop === "start" && settled && mounted;

    return (
        <div
            aria-hidden={!visible}
            className={`pointer-events-none fixed inset-0 z-10 transition-opacity duration-700 motion-reduce:transition-none ${
                visible ? "opacity-100" : "opacity-0"
            }`}
        >
            <div
                className={`absolute inset-0 ${
                    stacked
                        ? "bg-linear-to-t from-ink-900/90 via-ink-900/45 to-transparent"
                        : "bg-linear-to-r from-ink-900/80 via-ink-900/35 to-transparent"
                }`}
            />
            <div className={`absolute ${stacked ? "inset-x-5 bottom-16" : "left-14 top-1/2 max-w-xl -translate-y-1/2 tablet:left-10"}`}>
                <section
                    aria-label="소개"
                    className={`text-left text-cream-50 transition-transform duration-700 motion-reduce:transition-none ${
                        visible ? "translate-y-0" : "translate-y-3"
                    }`}
                >
                    <p className="text-sm font-medium tracking-[0.15em] text-cream-50/70">{HOME_GREETING}</p>
                    {/* 제목이 한 줄 소개를 겸한다. 첫 줄이 한 줄에 들어가도록 모바일은 화면 폭에 비례해 줄인다(20~30px). */}
                    <h1 className="mt-3 break-keep font-display text-4xl font-semibold leading-tight tracking-tight tablet:text-3xl mobile:text-[clamp(1.25rem,6.2vw,1.875rem)]">
                        {HOME_TAGLINE_LINES[0]} <br />
                        {HOME_TAGLINE_LINES[1]}
                    </h1>
                    <p className="mt-3 font-display text-2xl text-cream-50/85 mobile:text-xl">{ROLE}</p>
                    <div className={`mt-8 flex flex-wrap items-center gap-3 mobile:mt-6 ${visible ? "pointer-events-auto" : "pointer-events-none"}`}>
                        <button
                            type="button"
                            tabIndex={visible ? 0 : -1}
                            onClick={() => onGoTo("about")}
                            className={`rounded-full border border-cream-50/45 px-6 py-3 font-display text-base font-semibold text-cream-50 transition hover:bg-cream-50/10 ${BUTTON_FOCUS}`}
                        >
                            About
                        </button>
                        <button
                            type="button"
                            tabIndex={visible ? 0 : -1}
                            onClick={() => onGoTo(worksWaypoint(stacked))}
                            className={`rounded-full bg-accent px-6 py-3 font-display text-base font-semibold text-ink-900 transition hover:brightness-110 ${BUTTON_FOCUS}`}
                        >
                            Works
                        </button>
                        <button
                            type="button"
                            tabIndex={visible ? 0 : -1}
                            onClick={() => onGoTo("end")}
                            className={`rounded-full border border-cream-50/45 px-6 py-3 font-display text-base font-semibold text-cream-50 transition hover:bg-cream-50/10 ${BUTTON_FOCUS}`}
                        >
                            Contact
                        </button>
                    </div>
                </section>
            </div>
        </div>
    );
}
