import {Download} from "lucide-react";
import {PROJECT_ORDER} from "../../camera/stops.ts";
import {NAME, RESUME_PDF, TAGLINE} from "../../data/about.ts";
import {CONTACT_LINKS} from "../../data/contactLinks.ts";
import {ROLE} from "../../data/siteCopy.ts";
import {WORKS} from "../../data/works.ts";
import {CARD_TEXT} from "./cardStyle.ts";

const LINK_FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-900";

/**
 * 3D 없이 보는 요약 화면. 이 브라우저에서 3D(WebGL)를 쓸 수 없을 때 장면 대신 보여준다.
 * 안내 한 줄과 이름·직무·한 줄 소개, 이력서 PDF 다운로드 버튼, 프로젝트 3개(이름은 GitHub 링크, 요약, 포트폴리오 링크), 연락처(Email → GitHub)만 담은 한 화면이다.
 * 이력서 버튼은 About 카드와 같은 모양이다. 연락처 데이터(CONTACT_LINKS)에는 넣지 않는다. (3D 의 Contact 액자에도 같이 나오기 때문)
 */
export default function SummaryScreen() {
    return (
        // text-left: 가운데 정렬을 받지 않는다. break-keep: 한글을 어절 단위로 줄바꿈한다.
        <div className="fixed inset-0 z-40 overflow-y-auto break-keep bg-ink-900 px-6 py-12 text-left text-cream-50">
            <main className="mx-auto max-w-xl">
                <p role="status" className="rounded-card border border-cream-50/20 px-4 py-3 text-sm text-cream-300">
                    이 브라우저에서는 3D 화면을 표시할 수 없어 요약본을 보여드립니다.
                </p>

                <div className="mt-8 rounded-card bg-cream-50 p-8 text-ink-900 shadow-card mobile:p-5">
                    <h1 className="font-display text-3xl font-semibold tracking-tight">{NAME}</h1>
                    <p className="mt-1 font-display text-sm font-medium text-ink-500">{ROLE}</p>
                    <p className="mt-4 leading-relaxed">{TAGLINE}</p>

                    <a
                        href={RESUME_PDF.href}
                        download={RESUME_PDF.fileName}
                        title={`${RESUME_PDF.fileName} 내려받기`}
                        className={`mt-4 inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition mobile:px-4 ${CARD_TEXT.primary}
                            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900`}
                    >
                        <Download className="h-4 w-4" />
                        이력서 다운로드
                    </a>

                    <h2 className="mt-8 font-display text-xs font-semibold uppercase tracking-[0.2em] text-ink-500">Works</h2>
                    <ul className="mt-3 divide-y divide-cream-200/80">
                        {PROJECT_ORDER.map((key) => (
                            <li key={key} className="py-3">
                                <a
                                    href={WORKS[key].github}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`font-display font-semibold underline decoration-accent decoration-2 underline-offset-4 ${LINK_FOCUS}`}
                                >
                                    {WORKS[key].name}
                                </a>
                                <p className="mt-1 text-sm text-ink-500">{WORKS[key].summary}</p>
                                <a
                                    href={WORKS[key].portfolio}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`mt-1 inline-block text-sm underline underline-offset-4 ${LINK_FOCUS}`}
                                >
                                    포트폴리오 보기
                                </a>
                            </li>
                        ))}
                    </ul>

                    <h2 className="mt-8 font-display text-xs font-semibold uppercase tracking-[0.2em] text-ink-500">Contact</h2>
                    <ul className="mt-3 space-y-2 text-sm">
                        {CONTACT_LINKS.map(({key, label, value, href}) => (
                            <li key={key}>
                                <a
                                    href={href}
                                    target={key === "email" ? undefined : "_blank"}
                                    rel="noopener noreferrer"
                                    className={`underline underline-offset-4 ${LINK_FOCUS}`}
                                >
                                    {label}: {value}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            </main>
        </div>
    );
}
