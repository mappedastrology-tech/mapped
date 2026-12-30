/** What someone sees after /chinese-zodiac has found their animal. */
/* eslint-disable @next/next/no-img-element */
import { ZODIAC_ART, type ZodiacAnimal } from "@/lib/chineseZodiac";
import { ANIMAL_GUIDE, ELEMENT_GUIDE, clashOf, elementToYear, formatZodiacDate, secretFriendOf, triangleOf } from "@/lib/chineseZodiacGuide";
import type { AnimalResult } from "@/lib/calculators/chineseZodiac";
import { ELEMENT_DIGITS } from "@/lib/calculators/chineseZodiacCopy";
import { opening } from "@/lib/calculators/waitingCopy";
import type { Visit } from "./ChartTool";
import { an, curly } from "./pictures";
import ResultEnd from "./ResultEnd";

const Pic = ({ animal, size }: { animal: ZodiacAnimal; size: number }) => <img src={ZODIAC_ART[animal]} alt="" width={size} height={size} className="calc-animal" loading="lazy" />;

export default function ChineseZodiacResult({ birthDate, result, visit }: { birthDate: string; result: AnimalResult; visit: Visit }) {
  const { z, year, now } = result, guide = ANIMAL_GUIDE[z.animal];
  const friends = triangleOf(z.animal).filter((x) => x !== z.animal), secret = secretFriendOf(z.animal), clash = clashOf(z.animal);
  const [monthReads, monthFades] = opening(`${ANIMAL_GUIDE[z.innerAnimal].strengths} ${ANIMAL_GUIDE[z.innerAnimal].watchOuts}`);
  const [elReads, elFades] = opening(elementToYear(z.element, now.element));

  return (
    <div className="calc-result">
      <section className="calc-panel night calc-type" id="result" tabIndex={-1}>
        <div className="head">
          <p className="mh-eb">Your Chinese zodiac animal</p>
          <h2>You’re {an(`${z.element} ${z.animal}`)}.</h2>
          <p className="calc-line">{guide.summary}</p>
        </div>
        <figure className="art"><img src={ZODIAC_ART[z.animal]} alt={`A drawing of the ${z.animal}`} width={260} height={260} /></figure>
        <div className="body">
          <p>{guide.strengths} {guide.watchOuts}</p>
          <p>{curly(guide.symbol)}</p>
          {result.wrongAnimal
            ? <p className="calc-unsure">You were born before Chinese New Year, which came on {formatZodiacDate(result.newYear)}. That puts you in the year before. A list that starts the year on January 1 would call you {an(result.wrongAnimal)} by mistake.</p>
            : <p className="calc-try">Your Chinese year began on {formatZodiacDate(z.newYear)}, and you were born on {formatZodiacDate(birthDate)}.</p>}
          {result.close && <p className="calc-unsure">You were born within a day of the New Year. Mapped goes by the date where you were born. If you were born outside Asia, it may already have been the next day in China.</p>}
          {result.lichun && !result.close && <p className="calc-unsure">Some Chinese astrologers start the year at Lichun, the first day of spring in the solar calendar, which came on the other side of your birthday. Their charts may give you the neighboring animal.</p>}
        </div>
      </section>

      <div className="calc-two">
        <section className="calc-panel brass" id="element">
          <p className="mh-eb">Your element</p>
          <h2>{z.element}</h2>
          <p>{ELEMENT_GUIDE[z.element]}</p>
          <p className="calc-term">Chinese years ending in {ELEMENT_DIGITS[z.element]} are {z.element} years. Yours is {z.zodiacYear}.</p>
        </section>
        <section className="calc-panel lav" id="year">
          <p className="mh-eb">The Year of the {year.animal}, from {formatZodiacDate(year.start)}</p>
          <h2>What {year.year} means for {an(z.animal)}</h2>
          {year.says.slice(0, 2).map((r) => <p key={r.kind}>{curly(r.text)}</p>)}
        </section>
      </div>

      <section className="calc-panel paper" id="friends">
        <h2>Who the {z.animal} gets along with</h2>
        <ul className="calc-planets">
          <li><Pic animal={friends[0]} size={54} /><div><h3>{friends[0]} and {friends[1]}</h3><p>Tradition says these two are your natural allies, and the three of you support each other.</p></div></li>
          <li><Pic animal={secret} size={54} /><div><h3>{secret}</h3><p>This is your “secret friend,” the one animal that is said to look out for you quietly.</p></div></li>
          <li><Pic animal={clash} size={54} /><div><h3>{clash}</h3><p>This animal sits opposite yours, so tradition says the two of you may need more patience with each other.</p></div></li>
        </ul>
      </section>

      <ResultEnd visit={visit} from="chinese-zodiac"
        member={{ title: "Your other two animals are on your profile.", text: "Your profile has your month animal and your hour animal, and what this year means for you.", href: "/profile", button: "Open my profile" }}
        title="You have two more animals." intro="A full reading also looks at your birth month and your birth hour. You can read the rest in a free account."
        cards={[
          { key: "month", art: <Pic animal={z.innerAnimal} size={54} />, from: "From the month you were born", title: `Your month animal: ${z.innerAnimal}`, reads: `It’s often read as your private self. ${curly(monthReads)}`, fades: curly(monthFades) },
          { key: "hour", from: "From the hour you were born", title: "Your hour animal", reads: "It’s often read as the side of you that only the people closest to you see. It needs your birth time to work out." },
          { key: "year", from: `Your ${z.element} and this ${now.element} year`, title: "How your energy may hold up", reads: curly(elReads), fades: curly(elFades) },
        ]}
        heading="See all three of your animals for free." button="Show my other animals"
        inside={["Your month animal and your hour animal", "What the current Chinese year means for your animal and your element", "Your birth chart, your human design and your numbers, from the same birthday"]} />
    </div>
  );
}
