import {ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, FileText, Globe} from "lucide-react";
// GitHub 로고는 lucide-react 가 v1 에서 브랜드 아이콘을 뺐으므로 react-icons 를 그대로 쓴다.
import {FaGithub} from "react-icons/fa";
import type {CardSide} from "../../camera/projectComposition.ts";
import {PROJECT_ORDER, type ProjectKey} from "../../camera/stops.ts";
import {WORKS} from "../../data/works.ts";
import Card from "./Card.tsx";
import {CARD_TEXT, SIDE_TEXT_REM} from "./cardStyle.ts";

/** 이전/다음 버튼 안의 화살표. 터치에서는 버튼이 커지므로 같이 키운다. */
const ARROW_ICON = "h-4 w-4 pointer-coarse:h-5 pointer-coarse:w-5";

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
 * 프로젝트 카드 (이름, 기간·팀, 포트폴리오·GitHub·서비스 링크, 요약, 작업, 기술 스택)
 *
 * 링크는 "포트폴리오 보기"만 글자가 있는 주 버튼이고, GitHub·서비스는 아이콘 버튼이다(카드 영역을 덜 차지하도록. aria-label·title 로 이름을 알린다).
 * 링크 줄은 기간·팀 바로 아래에 둔다. 카드 맨 아래에 두면 스크롤이 필요한 크기에서 첫 화면 아래로 잘리고, 스크롤할 때 "아래로 스크롤" 알약에 가려진다. (실기기 QA 2026-12-14)
 *
 * 제목 옆에서 이전/다음 프로젝트(처음과 끝에서는 비활성), 오른쪽 위 뒤로가기 버튼과 Esc 안내(가로 화면만).
 * 이 버튼들은 터치 기기(pointer: coarse)에서만 44px 로 커진다. (마우스에서는 그대로. 링크 버튼은 항상 44px)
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
                        <p className={`whitespace-nowrap font-display text-sm font-semibold uppercase lining-nums tracking-[0.2em] mobile:text-xs ${CARD_TEXT.sub}`}>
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
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs transition-colors pointer-coarse:h-11 pointer-coarse:w-11 ${CARD_TEXT.back}
                                        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900
                                        disabled:pointer-events-none disabled:opacity-30`}
                                >
                                    {delta < 0 ? <ChevronLeft className={ARROW_ICON} /> : <ChevronRight className={ARROW_ICON} />}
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
                        className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors pointer-coarse:h-11 pointer-coarse:w-11 ${CARD_TEXT.back}
                            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900`}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                    {/* 키보드 안내는 카드가 옆에 서는 가로 화면에서만 보인다 */}
                    {!stacked && <kbd className={`font-display text-xs font-semibold ${CARD_TEXT.sub}`}>Esc</kbd>}
                </div>
            </div>

            <p className={`mt-1 flex flex-wrap gap-x-4 gap-y-1 font-display text-xl font-medium lining-nums mobile:text-sm ${CARD_TEXT.sub}`}>
                <span>{work.period}</span>
                <span>{work.team}</span>
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3 mobile:gap-2">
                {/* 포트폴리오 사이트(수치·문제 해결 글)로 이어 주는 것이 이 카드의 주 목적이라 글자가 있는 주 버튼으로 맨 앞에 둔다 */}
                <a
                    href={work.portfolio}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition mobile:px-3.5 ${CARD_TEXT.primary}
                        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900`}
                >
                    <FileText className="h-4 w-4" />
                    포트폴리오 보기
                    <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                    href={work.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub에서 보기"
                    title="GitHub에서 보기"
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition ${CARD_TEXT.secondary}
                        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900`}
                >
                    <FaGithub className="h-5 w-5" aria-hidden="true" />
                </a>
                {work.demo && (
                    <a
                        href={work.demo}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="서비스 보기"
                        title="서비스 보기"
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition ${CARD_TEXT.secondary}
                            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900`}
                    >
                        <Globe className="h-5 w-5" />
                    </a>
                )}
            </div>

            <p className="mt-4 text-base font-medium leading-snug mobile:text-lg">{work.summary}</p>

            {/* 목록 이름은 ul 의 aria-label 이 맡으므로 눈에 보이는 제목은 스크린리더가 한 번 더 읽지 않게 숨긴다 */}
            <p aria-hidden="true" className={`mt-4 font-display text-sm font-semibold tracking-[0.1em] mobile:text-xs ${CARD_TEXT.sub}`}>
                작업
            </p>
            <ul
                aria-label="작업"
                className={`mt-2 space-y-2 leading-relaxed ${stacked ? "text-sm" : ""}`}
                style={stacked ? undefined : {fontSize: `${SIDE_TEXT_REM}rem`}}
            >
                {work.contributions.map((item) => (
                    <li key={item} className="flex gap-3">
                        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                        <span>{item}</span>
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
        </Card>
    );
}
