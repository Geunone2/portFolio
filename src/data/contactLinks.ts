/** Contact 에 보여주는 연락 수단. 이메일과 GitHub 만 공개한다. (전화번호·블로그는 공개하지 않는다. 기획 확정 2026-12-02) */
export interface ContactLink {
    key: "email" | "github";
    label: string;
    /** 화면에 보이는 값 */
    value: string;
    href: string;
}

export const CONTACT_LINKS: readonly ContactLink[] = [
    {key: "email", label: "Email", value: "rmsdnjsaos@gmail.com", href: "mailto:rmsdnjsaos@gmail.com"},
    {key: "github", label: "GitHub", value: "github.com/geunone2", href: "https://github.com/geunone2"},
];
