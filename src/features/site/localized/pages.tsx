/**
 * B874: тело переведённых страниц. Классы те же, что у русских (`hm`, `pg-*`),
 * поэтому стили не дублируются; тексты целиком из `SiteContent`.
 */
import React from 'react';
import { authHrefFor } from '../../../../shared/authLanguagePath';
import { localizedPath } from '../../../../shared/siteLanguages';
import { formatTariffPrice, TARIFF_PRICES } from '../../../../shared/tariffPrices';
import {
  LOCALIZED_ARTICLES,
  localizedArticlePath,
  type TranslatedLanguageCode,
} from '../../../../shared/guides/localized';
import { AppleLogo, WindowsLogo } from '@phosphor-icons/react';
import { DESKTOP_DOWNLOAD_PATH, WINDOWS_DOWNLOAD_PATH } from '../DesktopDownload';
import { TARIFF_NAMES, type TariffTierId } from '../../tariffs/tariffsData';
import type { Card, Question, SiteContent } from './types';

interface PageProps {
  readonly code: TranslatedLanguageCode;
  readonly content: SiteContent;
}

const TIERS: readonly TariffTierId[] = ['free', 'go', 'pro', 'max'];
const PRICES: Readonly<Record<TariffTierId, number>> = {
  free: 0,
  go: TARIFF_PRICES.basic.RUB,
  pro: TARIFF_PRICES.pro.RUB,
  max: TARIFF_PRICES.max.RUB,
};

function Questions({ items }: { readonly items: readonly Question[] }) {
  return (
    <div className="pg-faq">
      <div>
        {items.map((item) => (
          <details key={item.question} className="pg-q">
            <summary>{item.question}</summary>
            <div className="pg-a">{item.answer}</div>
          </details>
        ))}
      </div>
    </div>
  );
}

function Plans({ code, content }: PageProps) {
  return (
    <div className="pg-tp pg-swipe">
      {TIERS.map((id) => {
        const tier = content.tiers[id];
        const best = id === 'pro';
        return (
          <div key={id} className={best ? 'pg-tc is-hl' : 'pg-tc'}>
            <span className="pg-nm">
              {TARIFF_NAMES[id]}
              {best ? <span className="pg-chip is-blue">{content.tariffs.recommended}</span> : null}
            </span>
            <span className="pg-who">{tier.who}</span>
            <span className="pg-pr">{formatTariffPrice(PRICES[id], 'RUB')}</span>
            <span className="pg-tm">{tier.term}</span>
            <ul>
              {tier.lead ? <li className="is-all">{tier.lead}</li> : null}
              {tier.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <a
              className={best ? 'pg-btn is-primary' : 'pg-btn'}
              href={authHrefFor('/signup', code)}
            >
              {tier.action}
            </a>
          </div>
        );
      })}
    </div>
  );
}

function Steps({ steps }: { readonly steps: readonly Card[] }) {
  return (
    <ol className="how">
      {steps.map((step, index) => (
        <li key={step.title}>
          <span className="n">{String(index + 1).padStart(2, '0')}</span>
          <h3>{step.title}</h3>
          <p>{step.text}</p>
        </li>
      ))}
    </ol>
  );
}

function HomeHow({ content }: PageProps) {
  const home = content.home;
  return (
    <>
      <section className="scr" id="how" aria-labelledby="how-heading">
        <div className="wrap">
          <div className="sh one">
            <div>
              <span className="label">{home.howKicker}</span>
              <h2 id="how-heading">{home.howHeading}</h2>
              <p className="lead">{home.howLead}</p>
            </div>
          </div>
          <Steps steps={home.steps} />
        </div>
      </section>
    </>
  );
}

function HomeOffer({ code, content }: PageProps) {
  const home = content.home;
  return (
    <>
      <section className="pg-sec pg">
        <div className="ps-wrap">
          <div className="pg-sh">
            <div>
              <h2>{home.tariffsHeading}</h2>
            </div>
            <p>
              <a className="pg-link" href={localizedPath('/tariffs', code)}>
                {home.tariffsLink}
              </a>
            </p>
          </div>
          <Plans code={code} content={content} />
        </div>
      </section>
      <section className="pg-sec pg">
        <div className="ps-wrap">
          <div className="pg-sh">
            <div>
              <h2>{home.faqHeading}</h2>
            </div>
            <p>
              <a className="pg-link" href={localizedPath('/faq', code)}>
                {home.faqLink}
              </a>
            </p>
          </div>
          <Questions items={home.faq} />
        </div>
      </section>
    </>
  );
}

const HOME_BLOG_POSTS = 3;

function HomeDownload({ content }: PageProps) {
  const home = content.home;
  return (
    <section className="scr sh0" id="download" aria-labelledby="download-heading">
      <div className="wrap">
        <div className="dl">
          <div>
            <span className="label">{home.downloadKicker}</span>
            <h2 id="download-heading">{home.downloadHeading}</h2>
            <p>{home.downloadText}</p>
          </div>
          <div className="bt">
            <a className="macbadge" href={WINDOWS_DOWNLOAD_PATH} download>
              <WindowsLogo className="apl" weight="fill" aria-hidden="true" />
              <span>
                <small>{home.downloadLead}</small>Windows
              </span>
            </a>
            <a className="macbadge" href={DESKTOP_DOWNLOAD_PATH} download>
              <AppleLogo className="apl" weight="fill" aria-hidden="true" />
              <span>
                <small>{home.downloadLead}</small>Mac
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function HomeBlog({ code, content }: PageProps) {
  const home = content.home;
  const posts = LOCALIZED_ARTICLES.filter(
    (article) => article.language === code && article.kind === 'blog',
  )
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, HOME_BLOG_POSTS);
  if (posts.length === 0) return null;
  return (
    <section className="scr sh0 blog" id="blog" aria-labelledby="blog-heading">
      <div className="wrap">
        <div className="sh">
          <div>
            <span className="label">{home.blogKicker}</span>
            <h2 id="blog-heading">{home.blogHeading}</h2>
          </div>
        </div>
        <div className="b3">
          {posts.map((post) => (
            <a href={localizedArticlePath(post)} key={post.slug}>
              <b>{post.h1}</b>
              <p>{post.description}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function HomeEnd({ code, content }: PageProps) {
  const home = content.home;
  return (
    <>
      <section className="scr end" aria-labelledby="end-heading">
        <div className="wrap">
          <div>
            <h2 id="end-heading">{home.endHeading}</h2>
            <p>{home.endText}</p>
            <div className="cta">
              <a className="btn primary lg" href={authHrefFor('/signup', code)}>
                {home.endAction}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function HomeBody(props: PageProps) {
  const home = props.content.home;
  return (
    <>
      <div className="pg">
        <Hero kicker={home.kicker} heading={home.heading} lead={home.lead}>
          <p>
            <a className="pg-btn is-primary" href={authHrefFor('/signup', props.code)}>
              {home.primary}
            </a>
          </p>
        </Hero>
      </div>
      <HomeHow {...props} />
      <HomeOffer {...props} />
      <HomeDownload {...props} />
      <HomeBlog {...props} />
      <HomeEnd {...props} />
    </>
  );
}

function Crumbs({ code, content, current }: PageProps & { readonly current: string }) {
  return (
    <nav className="ps-wrap pg-crumbs" aria-label={content.chrome.breadcrumbs}>
      <a href={localizedPath('/', code)}>{content.chrome.home}</a>
      <span aria-hidden="true">/</span>
      <span>{current}</span>
    </nav>
  );
}

function Hero({
  kicker,
  heading,
  lead,
  children,
}: {
  readonly kicker?: string;
  readonly heading: string;
  readonly lead: string;
  readonly children?: React.ReactNode;
}) {
  return (
    <section className="pg-hero is-short">
      <div className="ps-wrap">
        {kicker ? <span className="pg-eyebrow">{kicker}</span> : null}
        <h1>{heading}</h1>
        <p className="pg-lead">{lead}</p>
        {children}
      </div>
    </section>
  );
}

export function TariffsBody(props: PageProps) {
  const { tariffs, chrome } = props.content;
  return (
    <>
      <Crumbs {...props} current={chrome.pricing} />
      <Hero kicker={tariffs.kicker} heading={tariffs.heading} lead={tariffs.lead} />
      <section className="pg-sec is-first">
        <div className="ps-wrap">
          <Plans {...props} />
        </div>
      </section>
      <section className="pg-sec">
        <div className="ps-wrap">
          <div className="pg-sh">
            <div>
              <h2>{tariffs.stepsHeading}</h2>
            </div>
          </div>
          <div
            className="pg-modes pg-swipe"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- keyboard scroll of the card row
            tabIndex={0}
            role="group"
            aria-label={tariffs.stepsHeading}
          >
            {tariffs.steps.map((step) => (
              <div key={step.title} className="pg-mode">
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="pg-sec">
        <div className="ps-wrap">
          <div className="pg-sh">
            <div>
              <h2>{tariffs.paymentHeading}</h2>
            </div>
          </div>
          <Questions items={tariffs.payment} />
        </div>
      </section>
    </>
  );
}

export function FaqBody(props: PageProps) {
  const { faq, chrome } = props.content;
  return (
    <>
      <Crumbs {...props} current={chrome.faq} />
      <Hero heading={faq.heading} lead={faq.lead} />
      {faq.topics.map((topic) => (
        <section key={topic.title} className="pg-sec">
          <div className="ps-wrap">
            <div className="pg-sh">
              <div>
                <h2>{topic.title}</h2>
              </div>
            </div>
            <Questions items={topic.items} />
          </div>
        </section>
      ))}
    </>
  );
}

export function SupportBody(props: PageProps) {
  const { support, chrome } = props.content;
  return (
    <>
      <Crumbs {...props} current={chrome.support} />
      <Hero heading={support.heading} lead={support.lead} />
      <section className="pg-sec is-first">
        <div className="ps-wrap">
          <div
            className="pg-modes pg-swipe"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- keyboard scroll of the card row
            tabIndex={0}
            role="group"
            aria-label={support.heading}
          >
            {support.cards.map((card) => (
              <div key={card.title} className="pg-mode">
                <h2>{card.title}</h2>
                <p>{card.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function AboutBody(props: PageProps) {
  const { about, chrome } = props.content;
  return (
    <>
      <Crumbs {...props} current={chrome.about} />
      <Hero heading={about.heading} lead={about.lead} />
      {about.sections.map((section) => (
        <section key={section.title} className="pg-sec">
          <div className="ps-wrap">
            <h2>{section.title}</h2>
            {section.paragraphs.map((text) => (
              <p key={text} className="pg-lead">
                {text}
              </p>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
