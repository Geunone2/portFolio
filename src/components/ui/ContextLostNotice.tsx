/**
 * 그래픽 연결이 끊겼을 때의 안내 (화면 가운데)
 *
 * 컨텍스트가 끊기면 장면이 멈추거나 검게 보인다. three 가 복구하면 이 안내가 사라지고 장면이 이어지므로
 * 기다려 보라고 알리고, 복구되지 않을 때를 위해 새로고침 버튼을 둔다. 로딩 화면 위에서도 보인다(z-50).
 */
export default function ContextLostNotice() {
    return (
        <div
            role="alert"
            className="fixed top-1/2 left-1/2 z-50 w-[min(24rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 break-keep rounded-card bg-ink-900/95 p-6 text-center text-cream-50 shadow-card ring-1 ring-cream-50/20 backdrop-blur"
        >
            <p className="font-display text-lg font-semibold">3D 화면이 멈췄습니다</p>
            <p className="mt-2 text-sm text-cream-50/80">잠시 기다리면 다시 이어질 수 있습니다. 계속 멈춰 있으면 새로고침해 주세요.</p>
            <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-full bg-accent px-6 py-3 font-display text-base font-semibold text-ink-900 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream-50"
            >
                새로고침
            </button>
        </div>
    );
}
