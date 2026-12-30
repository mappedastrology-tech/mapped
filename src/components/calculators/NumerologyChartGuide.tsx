/** The part of /numerology-chart that explains the subject. Server-rendered. */
import Link from "next/link";
import { CORE_INFO, type CoreId } from "@/lib/numerologyPage";
import { nameChartFor } from "@/lib/calculators/nameNumbers";
import { EXAMPLE_DATE, EXAMPLE_NAME, EXPRESSION_LINE, LETTERS, NUMEROLOGY_CHART_ANSWER, NUMEROLOGY_CHART_QUESTIONS } from "@/lib/calculators/nameNumbersCopy";
import { Answer, FreeFold, Intro, Steps, Table, Words } from "./GuideParts";
import { Fold, Questions } from "./Fold";
import { numberArt } from "./LifePathResult";
import MoreCharts from "./MoreCharts";

export const NumerologyChartIntro = () => (
  <Intro eyebrow="Free numerology chart" title="Read the numbers in your name."
    text="In numerology, every letter stands for a number. Add up your full name and your birthday, and you get a chart that describes what you’re good at, what you want and how people see you."
    get={["You’ll see your expression number, from every letter of your name.", "You’ll see your life path and birthday numbers.", "You’ll see the adding, so you can check it yourself."]} />
);

const ORDER: CoreId[] = ["lifePath", "expression", "soulUrge", "personality", "birthday"];

export default function NumerologyChartGuide() {
  const example = nameChartFor(EXAMPLE_NAME, EXAMPLE_DATE)!;
  return (
    <>
      <Answer q="What is a numerology chart?" a={NUMEROLOGY_CHART_ANSWER}>
        <p>If you only want the number from your birthday, our <Link href="/lifepath">life path calculator</Link> is quicker and doesn’t need your name.</p>
      </Answer>

      <section className="calc-panel brass" id="letters">
        <h2>Which number does each letter have?</h2>
        <p>The alphabet is written out in rows of nine. This is the Pythagorean chart, which most numerologists in the United States and Europe use.</p>
        <Table caption="The Pythagorean letter chart" head={["Number", "Letters"]} rows={LETTERS.map(([n, l]) => [n, l.split(" ").join(", ")])} />
      </section>

      <Fold id="example" tone="lav" title="How do you work out a numerology chart by hand?">
        <p>Here’s {EXAMPLE_NAME}, a name we made up, with a birthday on March 14, 1994. Each name is added up on its own and brought down to one digit, and then the results are added together.</p>
        <Table stack caption={`The five main numbers for ${EXAMPLE_NAME}`} head={["Number", "Result", "The adding"]} rows={[
          ["Expression", example.numbers.expression, example.working.expression],
          ["Soul urge", example.numbers.soulUrge, example.working.soulUrge],
          ["Personality", example.numbers.personality, example.working.personality],
          ["Life path", example.numbers.lifePath, "The month, the day and the year are each brought down, then added together."],
          ["Birthday", example.numbers.birthday, "The 14th is 1 + 4."],
        ]} />
      </Fold>

      <Fold id="five" tone="paper" title="What do the five main numbers mean?">
        <Table stack caption="The five main numbers in a numerology chart" head={["Number", "What it’s about", "Where it comes from"]} rows={ORDER.map((id) => [CORE_INFO[id].name, CORE_INFO[id].row, CORE_INFO[id].from])} />
      </Fold>

      <Fold id="expression" tone="brass" title="What does each expression number mean?">
        <div className="calc-types four">
          {Object.entries(EXPRESSION_LINE).map(([n, line]) => (
            <article key={n}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={numberArt(Number(n))} alt="" width={84} height={84} loading="lazy" /><div><h3>Expression {n}</h3><p>{line}</p></div>
            </article>
          ))}
        </div>
      </Fold>

      <Steps title="How do you read your numbers together?" lead="Nobody is one number. The interesting part is where yours agree and where they pull apart."
        steps={[
          ["Start with your life path", "It’s the broadest one, so let it set the scene."],
          ["Add your expression", "It says what you’re good at along the way. If it matches your life path, that subject runs strongly through your life."],
          ["Compare soul urge and personality", "The first is what you want, and the second is what people see. A big gap between them can explain why new people misread you."],
          ["Look for a repeat", "A number that turns up twice or more counts double."],
          ["Check for 11, 22 or 33", "These master numbers are read as a stronger version of 2, 4 and 6, with more pressure attached."],
        ]} />

      <FreeFold here={["Your expression number, with the adding", "Your life path number", "Your birthday number"]}
        account={["Your soul urge and personality numbers", "Your maturity, balance and hidden passion numbers", "The numbers your name is missing", "Your numbers for this year, this month and today", "The chapters of your life, with their dates"]} />

      <Fold id="how" tone="lav" title="How does Mapped add up your name?">
        <p>Mapped splits your name into words, gives each letter its number and brings each word down before adding them together. It keeps 11, 22 and 33 as they are. Accents don’t matter, so é counts as e, and a Y is a vowel only where it sounds like one.</p>
        <p>Your name never leaves this page. The adding happens on your own device.</p>
      </Fold>

      <Questions list={NUMEROLOGY_CHART_QUESTIONS} />
      <Words text="Two of the numbers have pages of their own in our glossary." list={[["life-path-number", "Life path number"], ["personal-year-number", "Personal year number"], ["human-design", "Human design"], ["sun-sign", "Sun sign"]]} />
      <MoreCharts here="/numerology-chart" />
    </>
  );
}
