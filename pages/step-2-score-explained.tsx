import Link from 'next/link';
import {
  AppShell, ArticleBody, ArticleHeader, Callout, Faq, faqJsonLd, Hero, Icon, Section, Stage, StatStrip, StoreButton, Table,
} from '../components/app';
import type { FaqItem } from '../components/app';
import { HeroEnd, PageHead, Pitch, ResearchStyles } from '../components/app/research';
import { track } from '../lib/analytics';
import { NORM_SOURCE, PASS, MEAN, percentile, ordinal } from '../lib/readiness';

// "step 2 score explained" showed up as a TikTok content gap (searched often, few videos)
// on 2026-12-10. This is the page version of the voiced explainer video made for it, and
// the place a searcher lands from Google. Every number is from USMLE's own documents:
// the Score Interpretation Guidelines (updated 17 Aug 2026), the Examination Results and
// Scoring page, the Scores and Transcripts page and the sample Step 2 CK score report.
// The percentile numbers come from lib/readiness (NORM), so this page, /step-2-ck-percentiles
// and /readiness cannot disagree. The claim table lives in the marketing repo:
// marketing/instagram/out/explainers/2026-12-10_step2-score/REVIEW.md.

const CAMPAIGN = 'score_explained';
const PATH = '/step-2-score-explained';
const URL = `https://stepgunner.com${PATH}`;
const UPDATED = 'December 2026';
const H1 = 'Step 2 score, explained';
const DESC =
  'What your Step 2 CK score report means: the 1 to 300 scale, the 218 pass mark, your percentile, the ± 8 range and the Higher, Same and Lower boxes.';

const P250 = percentile(250);
const PCT_ROWS = [230, 240, 250, 260, 270];
const TASKS: [string, string][] = [
  ['Patient care: diagnosis', '40 to 50%'],
  ['Patient care: management', '35 to 45%'],
  ['Ethics and professionalism', '5 to 10%'],
  ['Systems-based practice and patient safety', '5 to 10%'],
];

const TOC: [string, string][] = [
  ['scale', 'It is a scale, not a percent or a curve'],
  ['pass', `${PASS} passes`],
  ['percentile', 'Your percentile is not on the report'],
  ['range', 'Your score is a range, not a point'],
  ['boxes', 'The boxes compare you with you'],
  ['when', 'When scores come out'],
  ['faq', 'Questions'],
  ['related', 'Related'],
];

const FAQ: FaqItem[] = [
  { q: 'Is Step 2 CK curved?',
    a: 'No. USMLE sets the passing standard in advance as a level of proficiency, so **no fixed percentage of examinees has to pass or fail**. Small differences in difficulty between forms are adjusted for statistically, which is why scores compare across forms and years.' },
  { q: 'How many questions do you need right to pass Step 2 CK?',
    a: `USMLE says examinees typically need **about 60% of items correct** to pass. The exact percentage varies from form to form. The passing score itself is ${PASS}.` },
  { q: 'What is the average Step 2 CK score?',
    a: `**${MEAN}** for first-takers from LCME-accredited schools in the 2025-26 academic year, with a standard deviation of 15.` },
  { q: 'What percentile is a 250 on Step 2 CK?',
    a: `About the **${ordinal(P250)} percentile**: ${P250}% of LCME first-takers from July 2023 to June 2026 scored lower. Your score report does not print a percentile. It comes from USMLE's norm table.` },
  { q: 'What does the plus or minus 8 on my score report mean?',
    a: 'It is the standard error of the estimate. If you retook the exam on different questions covering the same content, without learning or forgetting anything, your score would **land inside that range about two times out of three**.' },
  { q: 'Does a Higher box mean I did better than other test takers?',
    a: 'No. The Lower, Same and Higher columns compare each content area with **your own overall Step 2 CK performance**, not with other examinees. They show what to review, not where you rank.' },
];

export default function ScoreExplained() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'Step 2 Score Explained: What Your Step 2 CK Score Report Means',
      description: DESC,
      dateModified: '2026-12-10',
      author: { '@type': 'Person', name: 'Danny Varghese', description: 'MS4, Texas A&M College of Medicine', url: 'https://stepgunner.com' },
      publisher: { '@type': 'Organization', name: 'Step Gunner', url: 'https://stepgunner.com' },
      mainEntityOfPage: URL,
      about: ['USMLE Step 2 CK', 'Step 2 CK score report', 'Step 2 CK percentiles'],
      video: {
        '@type': 'VideoObject',
        name: 'Step 2 score, explained',
        description: 'The Step 2 CK score report in about a minute: the scale, the pass mark, percentiles, the plus or minus 8 range and the boxes.',
        thumbnailUrl: 'https://stepgunner.com/media/score/step-2-score-explained-poster.jpg',
        contentUrl: 'https://stepgunner.com/media/score/step-2-score-explained.mp4',
        uploadDate: '2026-12-10',
        duration: 'PT1M9S',
      },
    },
    faqJsonLd(FAQ),
  ];

  return (
    <>
      <PageHead metaTitle="Step 2 Score Explained: What Your Step 2 CK Score Report Means" metaDesc={DESC}>
        <link rel="canonical" href={URL} />
        <meta property="og:title" content="Step 2 score, explained" />
        <meta property="og:description" content={DESC} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={URL} />
        <meta property="og:image" content="https://stepgunner.com/api/og" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://stepgunner.com/api/og" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </PageHead>

      <AppShell campaign={CAMPAIGN} pageType="research">
        <ResearchStyles />
        <Hero>
          <ArticleHeader
            category="step2"
            eyebrow="Score interpretation"
            title={H1}
            accent="explained"
            dek="What the number on your Step 2 CK score report means, why it is not a percent, where your percentile comes from, what the ± 8 under it is telling you, and how to read the boxes. Every number is from USMLE's own documents."
            meta={[`Updated ${UPDATED}`, 'About 5 minutes']}
          />
          <HeroEnd />
        </Hero>

        <Stage category="step2">
          <div className="mk isl">
            <div className="se-watch">
              <video
                className="se-vid"
                controls
                playsInline
                preload="none"
                poster="/media/score/step-2-score-explained-poster.jpg"
                width={360}
                height={640}
                aria-label="Step 2 score, explained: a one minute video with captions"
              >
                <source src="/media/score/step-2-score-explained.mp4" type="video/mp4" />
              </video>
              <div className="se-sum">
                <p className="se-k">The whole page in about a minute</p>
                <ul>
                  <li><b>It is a scale, not a percent.</b> Scores run from 1 to 300, and nobody is curved against their test day.</li>
                  <li><b>{PASS} passes.</b> That typically takes about 60% of questions right.</li>
                  <li><b>The average is {MEAN}.</b> A 250 is the {ordinal(P250)} percentile, and the report does not print it.</li>
                  <li><b>Your score is ± 8.</b> Small gaps between two scores do not mean much.</li>
                  <li><b>The boxes compare you with you,</b> not with other test takers.</li>
                </ul>
              </div>
            </div>
          </div>
        </Stage>

        <ArticleBody toc={TOC}>
          <StatStrip items={[
            { value: String(PASS), label: <><span className="rs-sk">Passing score</span>for exams on or after July 1, 2025</> },
            { value: String(MEAN), label: <><span className="rs-sk">Average</span>LCME first-takers, 2025-26 academic year (SD 15)</> },
            { value: '± 8', tone: 'good', label: <><span className="rs-sk">Printed range</span>where a retake on new questions lands 2 times in 3</> },
          ]} />

          <Pitch
            kicker="Your own number"
            title="Put your practice scores on the same scale."
            body="The readiness check takes your NBME and UWSA scores with their dates and gives you a projected Step 2 CK range and the percentile that goes with it. Free, no account needed. Step Gunner is built for the weeks between forms: Next Best Step chains, CK Gold questions and spaced repetition that brings your misses back until they stick."
            primary={{ href: '/readiness', label: 'Check your Step 2 readiness', onClick: () => track('cta_predictor', { surface: CAMPAIGN, location: 'pitch_top' }) }}
            secondary={{ store: true, loc: 'top', label: 'Download Step Gunner' }}
          />

          <Section id="scale" n="" title="It is a scale, not a percent or a curve">
            <p className="prs">
              Step 2 CK is reported on a three-digit scale that runs from 1 to 300. A 250 is not 250
              out of 300, and it does not mean you got 83% of the questions right.
            </p>
            <p className="prs">
              It is not curved against the people who tested with you either. USMLE sets the passing
              standard in advance as a level of proficiency, so no fixed share of examinees has to pass
              or fail. Forms differ slightly in difficulty, and USMLE adjusts for that statistically,
              which is why a score means the same thing across forms and years.
            </p>
            <p className="prs">
              How many questions do you need right? USMLE says examinees typically need{' '}
              <b>about 60% of items correct</b> to pass, and the exact percentage varies from form to form.
            </p>
          </Section>

          <Section id="pass" n="" title={`${PASS} passes`}>
            <p className="prs">
              The minimum passing score is <b>{PASS}</b> for exams on or after July 1, 2025. Your report
              gives the pass or fail result next to the score. Step 1 has been reported as pass or fail
              only since January 26, 2022, so Step 2 CK is the Step exam that still carries a
              three-digit score.
            </p>
          </Section>

          <Section id="percentile" n="" title="Your percentile is not on the report">
            <p className="prs">
              Page 1 of the report shows your score, the pass or fail result and a chart of how recent
              first-takers scored. It does not print a percentile number. Your percentile comes from
              USMLE&apos;s norm table: the share of first-takers from LCME-accredited schools who scored
              lower than you.
            </p>
            <Table
              label="Step 2 CK percentiles at a glance"
              head={['Score', 'Percentile', 'Scored lower']}
              num={[1, 2]}
              hl={[PCT_ROWS.indexOf(250)]}
              minWidth={380}
              rows={PCT_ROWS.map((s) => [<b key="s">{s}</b>, ordinal(percentile(s)), `${percentile(s)}%`])}
            />
            <p className="prs">
              The 2025-26 average was <b>{MEAN}</b>, so a 250 sits just under the middle, at the{' '}
              {ordinal(P250)} percentile. Scores bunch up around the average, which is why 250 to 260
              moves you {percentile(260) - P250} percentile points and 270 to 280 moves you{' '}
              {percentile(280) - percentile(270)}.{' '}
              <Link href="/step-2-ck-percentiles">Look up any score on the percentiles page</Link>.
            </p>
            <p className="rs-fine">Source: {NORM_SOURCE}.</p>
          </Section>

          <Section id="range" n="" title="Your score is a range, not a point">
            <p className="prs">
              Page 1 of the report also prints your score <b>plus or minus 8 points</b>. That is the
              standard error of the estimate. If you retook the exam on a different set of questions
              covering the same content, without learning or forgetting anything, your score would land
              inside that range about two times out of three.
            </p>
            <p className="prs">
              USMLE publishes two related numbers. The standard error of measurement is about 6 points.
              The standard error of difference is about 8, and USMLE says two scores need to differ by at
              least two of those, about <b>16 points</b>, before it is likely the two people really differ
              in proficiency.
            </p>
            <Callout tone="tip" label="In practice">
              A 248 and a 252 are not meaningfully different scores. USMLE&apos;s own guidance says small
              differences in Step scores alone should not be the basis for selection decisions.
            </Callout>
          </Section>

          <Section id="boxes" n="" title="The boxes compare you with you">
            <p className="prs">
              Pages 2 and 3 of the report put each content area in a Lower, Same or Higher column. Those
              columns compare that area with <b>your own overall Step 2 CK performance</b>, not with other
              examinees. A Higher in one system means you did statistically better there than you did
              overall. It does not mean you beat anyone.
            </p>
            <Table
              label="How the exam splits by physician task"
              head={['Physician task', 'Share of the test']}
              num={[1]}
              minWidth={380}
              rows={TASKS.map(([t, w]) => [t, w])}
            />
            <p className="prs">
              Use the boxes to decide what to review, not to rank yourself. If you are retaking, USMLE
              recommends reviewing every content area anyway, because the exam is highly integrative.
            </p>
            <p className="rs-fine">Source: USMLE sample Step 2 CK score report (2026), items per test by physician task.</p>
          </Section>

          <Section id="when" n="" title="When scores come out">
            <p className="prs">
              Results are typically available within four weeks of your test date, though USMLE says to
              allow at least eight. You get an email from the organization that registered you, and the
              report stays on its website for about 365 days. After that, scores come only as an
              official transcript, for a fee.
            </p>
          </Section>

          <Section id="faq" n="" title="Questions">
            <Faq items={FAQ} />
          </Section>

          <Section id="related" n="" title="Related">
            <div className="mk isl">
              <div className="rel">
                <Link href="/step-2-ck-percentiles"><span className="rt">Look up the percentile for any score</span><Icon name="arrow" /></Link>
                <Link href="/step-2-score-by-specialty"><span className="rt">What score you need for your specialty</span><Icon name="arrow" /></Link>
                <Link href="/readiness"><span className="rt">Project your score from practice forms</span><Icon name="arrow" /></Link>
              </div>
              <p className="rs-fine">
                Sources: USMLE Score Interpretation Guidelines (updated 17 Aug 2026); USMLE Examination
                Results and Scoring; USMLE Scores and Transcripts; USMLE sample Step 2 CK score report.
              </p>
              <div className="rs-act"><StoreButton loc="end">Get Step Gunner</StoreButton></div>
            </div>
          </Section>
        </ArticleBody>
      </AppShell>
      <style jsx global>{`
        .mk .se-watch { display: grid; gap: 22px; align-items: center; max-width: 860px; }
        .mk .se-vid { width: min(100%, 340px); height: auto; aspect-ratio: 9 / 16; border-radius: 18px; background: #0e1530; display: block; }
        .mk .se-sum { min-width: 0; color: #e9edf7; }
        .mk .se-k { font-family: var(--mono, ui-monospace, monospace); font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: #9fb0d6; margin: 0 0 12px; }
        .mk .se-sum ul { margin: 0; padding-left: 20px; display: grid; gap: 12px; line-height: 1.5; list-style: disc; }
        .mk .se-sum li { color: rgba(233, 237, 247, .82); font-size: 16px; }
        .mk .se-sum li::marker { color: #7f9cff; }
        .mk .se-sum li b { color: #fff; }
        @media (min-width: 760px) { .mk .se-watch { grid-template-columns: 340px minmax(0, 1fr); gap: 36px; } }
      `}</style>
    </>
  );
}
