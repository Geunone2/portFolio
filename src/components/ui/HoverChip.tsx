import {useEffect, useRef, useState} from "react";
import {PROJECT_ORDER, type ProjectKey} from "../../camera/stops.ts";
import {PROJECT_NAMES} from "../../data/siteCopy.ts";

interface HoverChipProps {
    /** 커서가 올라가 있는 액자(없으면 null) */
    projectKey: ProjectKey | null;
}

/**
 * 커서가 올라간 액자의 프로젝트 이름 칩 ("CAVAC · 클릭해서 보기")
 *
 * 칩은 항상 마운트해 두고 보이기/숨기기만 한다(사라지는 동안에는 마지막 이름을 유지). 위치는 커서를 따라가되
 * React 렌더 없이 DOM 에 직접 반영하고, 화면 오른쪽 끝에서는 커서 왼쪽에 둔다. 장식이라 스크린리더에서는 숨기고 모바일 폭에서는 쓰지 않는다.
 */
export default function HoverChip({projectKey}: HoverChipProps) {
    const chipRef = useRef<HTMLDivElement | null>(null);
    const [lastKey, setLastKey] = useState<ProjectKey>(PROJECT_ORDER[0]);
    if (projectKey && projectKey !== lastKey) setLastKey(projectKey);

    useEffect(() => {
        let frame = 0;
        const onMouseMove = ({clientX, clientY}: MouseEvent) => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const chip = chipRef.current;
                if (!chip) return;
                const left = clientX + 16 + chip.offsetWidth > window.innerWidth ? clientX - 16 - chip.offsetWidth : clientX + 16;
                chip.style.transform = `translate(${left}px, ${clientY + 18}px)`;
            });
        };
        window.addEventListener("mousemove", onMouseMove);
        return () => {
            window.removeEventListener("mousemove", onMouseMove);
            cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <div
            ref={chipRef}
            aria-hidden="true"
            className={`pointer-events-none fixed top-0 left-0 z-30 whitespace-nowrap rounded-full bg-ink-900/85 px-3 py-1.5 text-xs text-cream-50
                ring-1 ring-cream-50/25 backdrop-blur transition-opacity duration-150 mobile:hidden ${projectKey ? "opacity-100" : "opacity-0"}`}
        >
            <span className="font-semibold">{PROJECT_NAMES[lastKey]}</span>
            <span className="text-cream-50/70"> · 클릭해서 보기</span>
        </div>
    );
}
