import {useEffect, useRef, useState, type ComponentType} from "react";
import {FaCheck, FaCopy, FaEnvelope, FaExternalLinkAlt, FaGithub} from "react-icons/fa";
import type {ScreenRect} from "../../camera/endRect.ts";
import {CONTACT_LINKS, type ContactLink} from "../../data/contactLinks.ts";
import {SIDE_TEXT_REM} from "./cardStyle.ts";

const ICONS: Record<ContactLink["key"], ComponentType<{"aria-hidden"?: boolean | "true"}>> = {
    email: FaEnvelope,
    github: FaGithub,
};

/**
 * 이 폭(px)보다 좁은 액자 캔버스에서는 가로 화면이어도 한 줄로 쌓는 배치를 쓴다.
 * 2단 배치는 오른쪽 칸이 좁아지면 이메일 주소가 글자 단위로 줄을 바꾸거나 잘리는데, 가로로 누운 휴대폰(약 325px)이 이 경우다.
 * 가로 화면 중 가장 좁게 2단으로 쓰는 800×600 의 캔버스가 480px 이다.
 */
const COMPACT_RECT_WIDTH = 440;

/** 이메일 주소를 복사했다는 표시가 남는 시간(ms) */
const COPIED_MS = 1800;

/** 이메일 주소 복사. `copied` 는 복사한 직후 잠깐 true. 클립보드를 쓸 수 없는 환경(권한 거부 등)에서는 아무 표시 없이 넘어간다. */
function useEmailCopy() {
    const [copied, setCopied] = useState(false);
    const timer = useRef(0);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    const copy = (value: string) => {
        navigator.clipboard?.writeText(value).then(() => {
            setCopied(true);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
        }, () => undefined);
    };
    return [copied, copy] as const;
}

interface ContactFrameProps {
    /** 액자 안쪽 캔버스가 화면에서 차지하는 사각형(px). 글씨를 이 안에 쓴다. */
    rect: ScreenRect;
    /** 모바일/세로 화면: 캔버스 폭이 좁아 제목 아래에 연락처를 한 줄씩 쌓는다. (가로 화면이어도 캔버스가 좁으면 같은 배치) */
    stacked: boolean;
    /** 카메라가 도착한 뒤에 true */
    visible: boolean;
}

/**
 * Contact (끝 정류장): 카드 없이 금색 액자 안쪽 캔버스에 직접 쓴다.
 *
 * 크기는 캔버스 폭(cqw)에 비례해서 액자가 화면에서 커지면 글자도 같이 커진다. 가로 화면은 2단(제목 | 연락처),
 * 세로·모바일 화면은 캔버스가 작아 한 줄로 쌓은 배치다. 둘 다 액자 안에 들어간다. 이메일은 복사 버튼, GitHub 는 새 창.
 * 처음 그린 다음 프레임에 떠올라 도착 직후 투명에서 나타나고, 보이지 않는 동안에는 초점·클릭을 받지 않는다.
 */
export default function ContactFrame({rect, stacked, visible}: ContactFrameProps) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        const id = requestAnimationFrame(() => setMounted(true));
        return () => cancelAnimationFrame(id);
    }, []);
    const [copied, copy] = useEmailCopy();
    const shown = visible && mounted;

    return (
        <section
            aria-label="연락처"
            inert={!shown}
            // text-left: 가운데 정렬을 받지 않는다. break-keep: 한글을 어절 단위로 줄바꿈한다.
            className={`fixed z-20 break-keep text-left text-ink-900 transition-opacity duration-700 motion-reduce:transition-none ${
                shown ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
            style={{left: rect.left, top: rect.top, width: rect.width, height: rect.height, containerType: "size"}}
        >
            {stacked || rect.width < COMPACT_RECT_WIDTH ? (
                <StackedLayout rectHeight={rect.height} copied={copied} onCopy={copy} />
            ) : (
                <WideLayout copied={copied} onCopy={copy} />
            )}
        </section>
    );
}

interface LayoutProps {
    copied: boolean;
    onCopy: (value: string) => void;
}

const LINK_FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

/**
 * 가로 화면: 왼쪽 제목, 구분선, 오른쪽 연락처 목록(라벨 위·값 아래)
 * 값은 줄임표로 자르지 않고, 칸이 좁을 때(태블릿 폭)만 줄을 바꿔 이메일 주소가 끝까지 보이게 한다.
 */
function WideLayout({copied, onCopy}: LayoutProps) {
    return (
        <div className="flex h-full items-center" style={{padding: "0 5cqw", gap: "4cqw"}}>
            <div style={{flex: "0 0 34%"}}>
                <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-ink-500">Contact</p>
                <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight">문의하기</h2>
            </div>
            <div aria-hidden="true" className="shrink-0 bg-cream-300" style={{width: 1, height: "62%"}} />
            <ul className="flex min-w-0 flex-1 flex-col" style={{gap: "1.6cqw"}}>
                {CONTACT_LINKS.map(({key, label, value, href}) => {
                    const Icon = ICONS[key];
                    return (
                        <li key={key} className="flex items-center" style={{gap: "1cqw"}}>
                            <a
                                href={href}
                                target={key === "email" ? undefined : "_blank"}
                                rel="noopener noreferrer"
                                className={`group flex min-w-0 flex-1 items-center ${LINK_FOCUS}`}
                                style={{gap: "1.6cqw"}}
                            >
                                <span
                                    className="flex shrink-0 items-center justify-center rounded-full bg-cream-100/80"
                                    style={{width: "max(36px, 4.4cqw)", height: "max(36px, 4.4cqw)", fontSize: "max(15px, 2cqw)"}}
                                >
                                    <Icon aria-hidden="true" />
                                </span>
                                <span className="min-w-0">
                                    <span className="block font-display text-sm font-semibold text-ink-500">{label}</span>
                                    <span
                                        className="block font-medium underline decoration-accent decoration-2 underline-offset-4 [overflow-wrap:anywhere] group-hover:decoration-4"
                                        style={{fontSize: `${SIDE_TEXT_REM}rem`}}
                                    >
                                        {value}
                                    </span>
                                </span>
                                {key !== "email" && <FaExternalLinkAlt aria-hidden="true" className="ml-auto shrink-0 text-ink-500" style={{fontSize: "max(11px, 1.3cqw)"}} />}
                            </a>
                            {key === "email" && <CopyButton value={value} copied={copied} onCopy={onCopy} className="gap-2 px-4 py-1.5" />}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

/** 세로·모바일 화면: 제목 아래에 연락처를 한 줄씩 쌓는다. 작은 휴대폰은 액자가 낮아 위 글자를 뺀다. */
function StackedLayout({rectHeight, copied, onCopy}: LayoutProps & {rectHeight: number}) {
    return (
        <div className="flex h-full flex-col justify-center text-left" style={{padding: "0 5cqw", gap: "4cqw"}}>
            <div>
                {/* 작은 휴대폰은 액자가 낮아(약 160px) 위 글자를 빼야 제목과 두 줄이 들어간다 */}
                {rectHeight >= 190 && <p className="mb-1 font-display text-sm font-semibold uppercase tracking-[0.2em] text-ink-500 mobile:text-xs">Contact</p>}
                <h2 className="font-display text-4xl font-semibold tracking-tight mobile:text-3xl">문의하기</h2>
            </div>
            <ul className="flex flex-col" style={{gap: "3.2cqw"}}>
                {CONTACT_LINKS.map(({key, label, value, href}) => {
                    const Icon = ICONS[key];
                    return (
                        <li key={key} className="flex items-center" style={{gap: "2cqw"}}>
                            <a
                                href={href}
                                target={key === "email" ? undefined : "_blank"}
                                rel="noopener noreferrer"
                                className={`group flex min-w-0 flex-1 items-center ${LINK_FOCUS}`}
                                style={{gap: "2.4cqw"}}
                            >
                                <span
                                    className="flex shrink-0 items-center justify-center rounded-full bg-cream-100/80"
                                    style={{width: "max(30px, 9.6cqw)", height: "max(30px, 9.6cqw)", fontSize: "max(14px, 4cqw)"}}
                                >
                                    <Icon aria-hidden="true" />
                                </span>
                                <span className="min-w-0 truncate text-sm font-medium underline decoration-accent decoration-2 underline-offset-4 group-hover:decoration-4">
                                    <span className="sr-only">{label}: </span>
                                    {value}
                                </span>
                                {key !== "email" && <FaExternalLinkAlt aria-hidden="true" className="ml-auto shrink-0 text-ink-500" style={{fontSize: "max(10px, 2.8cqw)"}} />}
                            </a>
                            {key === "email" && <CopyButton value={value} copied={copied} onCopy={onCopy} className="gap-1.5 px-3 py-1" compact />}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

interface CopyButtonProps extends LayoutProps {
    value: string;
    className: string;
    /** 아주 좁은 화면(359px 이하)에서는 글자를 숨기고 아이콘만 보인다 */
    compact?: boolean;
}

function CopyButton({value, copied, onCopy, className, compact = false}: CopyButtonProps) {
    return (
        <button
            type="button"
            aria-label={copied ? "이메일 주소를 복사했습니다" : "이메일 주소 복사"}
            onClick={() => onCopy(value)}
            className={`flex shrink-0 items-center rounded-full bg-cream-100 text-sm font-medium text-ink-900 transition-colors hover:bg-cream-200 ${LINK_FOCUS} ${className}`}
        >
            {copied ? <FaCheck aria-hidden="true" /> : <FaCopy aria-hidden="true" />}
            <span className={compact ? "max-[359px]:sr-only" : undefined}>{copied ? "복사됨" : "복사"}</span>
        </button>
    );
}
