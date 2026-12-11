import {FaArrowLeft, FaChevronLeft, FaChevronRight, FaExternalLinkAlt, FaFileAlt, FaGithub} from "react-icons/fa";
import type {CardSide} from "../../camera/projectComposition.ts";
import {PROJECT_ORDER, type ProjectKey} from "../../camera/stops.ts";
import {WORKS} from "../../data/works.ts";
import Card from "./Card.tsx";
import {CARD_TEXT, SIDE_TEXT_REM} from "./cardStyle.ts";

interface ProjectCardProps {
    projectKey: ProjectKey;
    /** 카드가 서는 쪽: 액자가 걸린 벽의 반대쪽 */
    side: CardSide;
    stacked: boolean;
    /** 카메라가 도착한 뒤에 true */
    visible: boolean;
    /** 이전(-1)/다음(1) 프로젝트로 이동 */
    onStep: (delta: -1 | 1) => void;
    /** 프로젝트에서 나가기 */
    onLeave: () => void;
}

/**
 * 프로젝트 카드 (이름, 기간·팀, 요약, 주요 기능, 기술 스택, 포트폴리오·GitHub·서비스 링크)
 *
 * 제목 옆에서 이전/다음 프로젝트(처음과 끝에서는 비활성), 오른쪽 위 뒤로가기 버튼과 Esc 안내(가로 화면만).
 * 글자 크기 규칙은 About 카드와 같다. 다른 프로젝트로 바뀌면 `key` 로 새로 그려 스크롤이 맨 위에서 시작한다.
 */
export default function ProjectCard({projectKey, side, stacked, visible, onStep, onLeave}: ProjectCardProps) {
    const work = WORKS[projectKey];
    const position = PROJECT_ORDER.indexOf(projectKey);

    return (
        <Card key={projectKey} label={`${work.name} 프로젝트 카드`} side={side} stacked={stacked} visible={visible}>
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <p className={`font-display text-sm font-semibold uppercase lining-nums tracking-[0.2em] mobile:text-xs ${CARD_TEXT.sub}`}>
                            Works · {String(position + 1).padStart(2, "0")} / {String(PROJECT_ORDER.length).padStart(2, "0")}
                        </p>
                        {([-1, 1] as const).map((delta) => {
                            const neighbor = PROJECT_ORDER[position + delta];
                            return (
                                <button
                                    key={delta}
                                    type="button"
                                    disabled={!neighbor}
                                    aria-label={delta < 0 ? "이전 프로젝트" : "다음 프로젝트"}
                                    title={neighbor ? `${delta < 0 ? "이전" : "다음"}: ${WORKS[neighbor].name} (${delta < 0 ? "←" : "→"})` : undefined}
                                    onClick={() => onStep(delta)}
                                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs transition-colors ${CARD_TEXT.back}
                                        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900
                                        disabled:pointer-events-none disabled:opacity-30`}
                                >
                                    {delta < 0 ? <FaChevronLeft /> : <FaChevronRight />}
                                </button>
                            );
                        })}
                    </div>
                    <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight mobile:text-3xl">{work.name}</h2>
                </div>
                <div className="flex shrink-0 flex-col items-center gap-1">
                    <button
                        type="button"
                        aria-label="뒤로가기"
                        title="뒤로가기 (Esc)"
                        onClick={onLeave}
                        className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${CARD_TEXT.back}
                            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900`}
                    >
                        <FaArrowLeft />
                    </button>
                    {/* 키보드 안내는 카드가 옆에 서는 가로 화면에서만 보인다 */}
                    {!stacked && <kbd className={`font-display text-xs font-semibold ${CARD_TEXT.sub}`}>Esc</kbd>}
                </div>
            </div>

            <p className={`mt-1 flex flex-wrap gap-x-4 gap-y-1 font-display text-xl font-medium lining-nums mobile:text-sm ${CARD_TEXT.sub}`}>
                <span>{work.period}</span>
                <span>{work.team}</span>
            </p>

            <p className="mt-4 text-base font-medium leading-snug mobile:text-lg">{work.summary}</p>

            <ul
                className={`mt-3 space-y-2 leading-relaxed ${stacked ? "text-sm" : ""}`}
                style={stacked ? undefined : {fontSize: `${SIDE_TEXT_REM}rem`}}
            >
                {work.points.map((point) => (
                    <li key={point} className="flex gap-3">
                        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                        <span>{point}</span>
                    </li>
                ))}
            </ul>

            <ul className="mt-3 flex flex-wrap gap-2" aria-label="기술 스택">
                {work.stack.map((tech) => (
                    <li key={tech} className={`rounded-full px-3 py-1 text-[0.7rem] font-medium leading-[1.333] mobile:text-xs ${CARD_TEXT.chip}`}>
                        {tech}
                    </li>
                ))}
            </ul>

            <div className="mt-4 flex flex-wrap gap-3">
                {/* 포트폴리오 사이트(수치·문제 해결 글)로 이어 주는 것이 이 카드의 주 목적이라 주 버튼으로 맨 앞에 둔다 */}
                <a
                    href={work.portfolio}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${CARD_TEXT.primary}
                        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900`}
                >
                    <FaFileAlt />
                    포트폴리오 보기
                    <FaExternalLinkAlt className="text-xs" />
                </a>
                <a
                    href={work.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${CARD_TEXT.secondary}
                        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900`}
                >
                    <FaGithub />
                    GitHub에서 보기
                    <FaExternalLinkAlt className="text-xs" />
                </a>
                {work.demo && (
                    <a
                        href={work.demo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${CARD_TEXT.secondary}
                            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900`}
                    >
                        서비스 보기
                        <FaExternalLinkAlt className="text-xs" />
                    </a>
                )}
            </div>
        </Card>
    );
}
