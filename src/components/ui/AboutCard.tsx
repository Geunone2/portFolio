import {Download} from "lucide-react";
import {COMPOSED_STOPS} from "../../camera/stopComposition.ts";
import {INTRO_PARAGRAPHS, NAME, RESUME_PDF, TAGLINE} from "../../data/about.ts";
import {ROLE} from "../../data/siteCopy.ts";
import Card from "./Card.tsx";
import {CARD_TEXT, SIDE_TEXT_REM} from "./cardStyle.ts";

interface AboutCardProps {
    stacked: boolean;
    /** 카메라가 도착한 뒤에 true */
    visible: boolean;
}

/**
 * About 카드 (이름, 직무, 한 줄 소개, 자기소개 5문장, 이력서 PDF 다운로드 버튼)
 *
 * 글자 크기 규칙(125% 배율 기준): 위 글자 17.5 · 제목 45 · 부제 25 · 한 줄 소개 20 · 본문 17.5. 프로젝트 카드와 같다.
 * 카드가 서는 쪽은 About 구도(COMPOSED_STOPS.about.side)가 정한다.
 */
export default function AboutCard({stacked, visible}: AboutCardProps) {
    return (
        <Card label="자기소개 카드" side={COMPOSED_STOPS.about.side} stacked={stacked} visible={visible}>
            <p className={`font-display text-sm font-semibold uppercase tracking-[0.2em] mobile:text-xs ${CARD_TEXT.sub}`}>About</p>
            <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight mobile:text-3xl">{NAME}</h2>
            <p className={`mt-1 font-display text-xl font-medium mobile:text-sm ${CARD_TEXT.sub}`}>{ROLE}</p>

            <p className="mt-4 text-base font-medium leading-snug mobile:text-lg">{TAGLINE}</p>
            <div
                className={`mt-3 space-y-3 border-t pt-3 leading-relaxed ${stacked ? "text-sm" : ""} ${CARD_TEXT.divider}`}
                style={stacked ? undefined : {fontSize: `${SIDE_TEXT_REM}rem`}}
            >
                {INTRO_PARAGRAPHS.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                ))}
            </div>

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
        </Card>
    );
}
