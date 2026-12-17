import HomeLink from "@/components/HomeLink";

/**
 * The laptop sign-up page's left half.
 *
 * On a laptop, the homepage's "Make your free chart" box used to land on the
 * phone app's welcome screen, a narrow column in the middle of a wide window.
 * Taylor found that confusing. Laptops now skip that screen (see the
 * onboarding page) and get this panel beside the birth-details form instead:
 * what Mapped is, what they get, and the address they're signing up with.
 *
 * Hidden below lg, so phones and the app are unchanged.
 */
export default function DeskSignupPanel({ email }: { email: string }) {
  return (
    <aside
      className="hidden lg:flex relative z-10 flex-col justify-between w-[46%] max-w-[680px] shrink-0 px-14 py-12 overflow-hidden"
      style={{
        background: "#0f1a30 url(/night-sky.webp) center / cover no-repeat",
        color: "#efe7da",
      }}
      aria-label="About your free Mapped account"
    >
      <HomeLink className="text-[34px] leading-none tracking-tight w-fit" aria-label="Mapped home">
        <span style={{ fontFamily: "'Bodoni Moda', serif", fontStyle: "italic", fontWeight: 400 }}>mapp</span>
        <span style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, letterSpacing: "-0.02em" }}>ed.</span>
      </HomeLink>

      <div className="max-w-[460px]">
        <h1
          className="text-[56px] leading-[1.02] mb-5"
          style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400 }}
        >
          Make your free chart.
        </h1>
        <p className="text-[17px] leading-relaxed mb-8" style={{ color: "rgba(239,231,218,0.85)" }}>
          Tell us when and where you were born, and Mapped builds your whole birth chart in a few seconds.
        </p>
        <ul className="flex flex-col gap-4 text-[15px] leading-relaxed" style={{ color: "rgba(239,231,218,0.9)" }}>
          <li className="flex gap-3"><span aria-hidden="true" style={{ color: "#e8b4b8" }}>✦</span>You see your Sun, Moon and rising sign, with what each one means for you.</li>
          <li className="flex gap-3"><span aria-hidden="true" style={{ color: "#e8b4b8" }}>✦</span>You can add your partner, friends and family and see how you fit together.</li>
          <li className="flex gap-3"><span aria-hidden="true" style={{ color: "#e8b4b8" }}>✦</span>Every morning you get a reading written for your chart.</li>
        </ul>
      </div>

      <p className="text-[13px]" style={{ color: "rgba(239,231,218,0.7)" }}>
        {email
          ? <>You&rsquo;re signing up as <strong style={{ color: "#efe7da", fontWeight: 600 }}>{email}</strong>. It&rsquo;s free, and you don&rsquo;t need a card.</>
          : <>It&rsquo;s free, and you don&rsquo;t need a card.</>}
      </p>
    </aside>
  );
}
