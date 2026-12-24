import type { CheckedContent, PackageLine } from './profilePackage';
import {
  PROFILE_PACKAGE_CLARIFY_MAX,
  PROFILE_PACKAGE_MAX_LINES,
} from '../../shared/profilePackage';
import type { PackageOutput } from './profilePackagePrompt';
import type { PackagePlace, PackagePlaceLine, PackageRequest } from './profilePackageRequest';
import { arithmeticFails, speaksInFirstPerson } from './experienceFactRewrite';
import { withEnglishThousands } from './englishNumbers';
import { nameTokens, sameName, unsourcedNames } from './profilePackageNames';
import {
  asksForAbout,
  knowledgeOf,
  knownOnlyNames,
  longestList,
  namesOwner,
  requestedAboutSentences,
  sentenceCount,
  sentencesOf,
  tellsDoing,
} from './profilePackageSources';
import {
  genders,
  founderTitle,
  httpsUrl,
  lostNumbers,
  missingScale,
  nameKey,
  sameNewPlace,
  sameProject,
  sentence,
  type Gender,
  clean,
} from './profilePackageText';
import { sameSkill } from './skillIdentity';
import { splitSkill } from './skillSplit';
import { saysTheSame, stems } from './textStems';
import { lostSpans } from './shortSpans';
import { textLanguage, type ProfileLanguage } from './profileLanguage';
import { longerThanPlace, type PlaceDates } from './periodConflict';
import { editedTexts, writtenBefore } from './profilePackageCard';
import { sourceMark } from './profilePackageContinuity';
import { toldBefore } from './profilePackageMeasures';
import { quantityFacts, unsourcedQuantities } from './quantityFacts';

/**
 * Ответ модели становится пакетом только здесь: каждая строка стоит на словах кандидата или на
 * тексте профиля, написана языком раздела, не от первого лица и не повторяет то, что уже есть.
 */
export interface PackageCheck {
  readonly content: CheckedContent;
  /** Строки сверх предела пакета. */
  readonly overflow: readonly PackageLine[];
  /** Что модель может исправить со второй попытки. */
  readonly problems: readonly string[];
  /** Ответу не хватает целого раздела или нескольких строк: стоит спросить ещё раз. */
  readonly incomplete: boolean;
  /** Результатов много, а новых навыков почти нет: о них стоит спросить один раз. */
  readonly fewSkills: boolean;
  /** Навыков мало и в самом профиле: модель ответила небрежно. */
  readonly thin: boolean;
  /** Рассказ длинный, а правок единицы: модель закончила сама, не дочитав, и отбрасывать было нечего. */
  readonly sparse: boolean;
}

const LINE_MIN = 8;
const LINE_MAX = 400;
const ABOUT_MAX = 2_000;
/** Перечень длиннее — это уже навыки, а не рассказ о человеке. */
const ABOUT_LIST_MAX = 7;
const ABOUT_SENTENCE_CHARS = 280;
const SKILL_MAX = 60;
const LABEL_MAX = 300;
/** Метки рассказа и разговорные обороты, которых в резюме не бывает. */
const CHAT_TALK =
  /(?:^|[^\p{L}])(?:проект\s*№?\s*\d+|project\s*#?\d+|часть\s*\d+|факт:|наверное|по-моему|скорее всего|вроде бы|как бы|короче|в общем-то|честно говоря)(?=$|[^\p{L}])/iu;
/** Слабое место прямо в тексте правки: строка не идёт в профиль, даже если модель его не отметила. */
const WEAKNESS =
  /(?:не\s+(?:умею|умеет|удалось|смог\p{L}*|справил\p{L}*|хватает|хватило|получил\p{L}*|довел\p{L}*|развивал\p{L}*|разбираюсь)|пока\s+(?:не|нет|без)(?!\p{L})|продаж\s+(?:пока\s+)?нет|слаб(?:ое|ые|ая)\s+(?:мест|сторон)|провал|weakness|failed to|not yet|struggled|lack of experience)/iu;

/** «Руковожу», «веду», «отвечаю»: первое лицо без местоимения. */
const FIRST_PERSON_VERB =
  /(?:^|[^\p{L}])(?:руковожу|веду|пишу|вожу|делаю|умею|хочу|могу|\p{L}{2,}(?:аю|яю|ирую|изую|аюсь|яюсь))(?=$|[^\p{L}])/iu;
const REFUSED_FOR_RETRY = 2;
const RESULTS_WITH_SKILLS = 3;
const SKILLS_EXPECTED = 4;
/** Полные пакеты длинного рассказа дают строку на 40–65 знаков, оборванный дал одну на 400 (замер 23.12). */
const LONG_STORY_CHARS = 500;
const CHARS_PER_LINE = 80;
const LINES_ENOUGH = 20;

interface Evidence {
  readonly sentences: string[];
  readonly sourceFactIds: string[];
  /** Все ключи строки отмечены слабым местом. */
  readonly weak: boolean;
}

/** «Заведи отдельно», «оставь параллельно»: как разложить профиль, а не что сделано. */
const LAYOUT_REQUEST =
  /(?:^|[^\p{L}])(?:заведи|оставь|размести|перенеси|вынеси)(?=$|[^\p{L}])|^(?:please\s+)?(?:keep|move|put|split)\s/iu;
const PARALLEL = /параллельн|parallel|alongside/iu;
const DATES_ONLY = /параллельн|parallel|(?:19|20)\d{2}/iu;

/** Просьба о разделах, пересказанная как результат: «вёл параллельно с ноября 2025». */
function retellsLayout(text: string, sentences: readonly string[]): boolean {
  return (
    sentences.length > 0 &&
    sentences.every((said) => LAYOUT_REQUEST.test(said)) &&
    DATES_ONLY.test(text) &&
    quantityFacts(text).every(({ value }) => value >= 1900 && value < 2100)
  );
}

const NO_EVIDENCE: Evidence = { sentences: [], sourceFactIds: [], weak: false };

class PackageChecker {
  private readonly lines: PackageLine[] = [];
  private readonly problems: string[] = [];
  private readonly story: ReadonlyMap<string, string>;
  private readonly facts: ReadonlyMap<string, { readonly memoryId: string; readonly text: string }>;
  private readonly weak: ReadonlySet<string>;
  /** Предложения рассказа без вставленной вакансии и чужих писем. */
  private readonly own: PackageRequest['sentences'];
  private readonly foreign: ReadonlySet<string>;
  private readonly gender: Gender | undefined;
  private aboutRefused = false;
  /** Итоги без чисел: замечание снимается, когда прежние строки заменил другой, удачный. */
  private readonly weakSummaries: { readonly problem: string; readonly ids: string[] }[] = [];
  /** Сколько предложений кандидат просит в новом «О себе»; не просил — `undefined`. */
  private readonly aboutAsked: number | undefined;
  private readonly knowledge: ReadonlySet<string>;
  /** Старые записи, где назван работодатель или проект: только они и говорят, куда их отнести. */
  private readonly placed: ReadonlySet<string>;
  /** Просьба «оставь параллельно» попала в текст правки: ответ стоит исправить. */
  private layoutLeaked = false;
  /** Строки профиля, вместо которых уже встала новая. */
  private readonly taken = new Set<string>();
  private conflict: { readonly said: string; readonly group: string } | undefined;

  constructor(
    private readonly request: PackageRequest,
    private readonly output: PackageOutput,
  ) {
    this.foreign = new Set(output.foreign);
    this.own = request.sentences.filter(({ key }) => !this.foreign.has(key));
    this.story = new Map(this.own.map(({ key, text }) => [key, text]));
    this.facts = new Map(request.facts.map((fact) => [fact.key, fact]));
    this.weak = new Set(output.weak);
    this.knowledge = knowledgeOf([...this.story.values()]);
    this.aboutAsked = requestedAboutSentences([...this.story.values()]);
    const owners = [
      ...request.places.map(({ employer }) => employer),
      ...request.projects.map(({ name }) => name),
      ...output.places.map((place) => place.new?.employer ?? ''),
    ].filter(Boolean);
    this.placed = new Set(
      request.facts
        .filter(({ text }) => owners.some((owner) => namesOwner(text, owner)))
        .map(({ key }) => key),
    );
    const own = genders(this.own.map(({ text }) => text));
    this.gender = new Set(own).size === 1 ? own[0] : undefined;
  }

  run(): PackageCheck {
    this.about();
    this.places();
    this.projects();
    this.skills();
    this.wishes();
    this.removals();
    this.missedAbout();
    const used = new Set(this.lines.flatMap((line) => line.sourceFactIds));
    const droppedFactIds = [...this.weak].flatMap((key) => {
      const memoryId = this.facts.get(key)?.memoryId;
      return memoryId && !used.has(memoryId) ? [memoryId] : [];
    });
    const results = this.lines.filter(({ kind }) => kind === 'result').length;
    const added = this.lines.filter(({ kind }) => kind === 'skill').length;
    const fewSkills = results >= RESULTS_WITH_SKILLS && added < SKILLS_EXPECTED;
    const missed = [...this.missedNumbers(), ...this.erasedNumbers(), ...this.erasedNames()];
    const summaries = this.weakSummaries.filter(({ ids }) => !ids.some((id) => this.taken.has(id)));
    this.problems.push(...summaries.map(({ problem }) => problem));
    const incomplete =
      this.aboutRefused ||
      this.layoutLeaked ||
      summaries.length > 0 ||
      missed.length > 0 ||
      this.problems.length >= REFUSED_FOR_RETRY;
    this.problems.push(...missed);
    const clarify = this.clarify();
    if (fewSkills)
      this.refuse(
        `skills: новых навыков ${added}; назови технологии, методы и умения из рассказа, которых нет в профиле`,
      );
    return {
      incomplete,
      fewSkills,
      thin: fewSkills && added + this.request.skills.length < SKILLS_EXPECTED,
      sparse: this.sparse(),
      overflow: this.lines.slice(PROFILE_PACKAGE_MAX_LINES),
      content: {
        lines: this.lines.slice(0, PROFILE_PACKAGE_MAX_LINES),
        droppedFactIds,
        ...(clarify ? { clarify } : {}),
      },
      problems: this.problems,
    };
  }

  private sparse(): boolean {
    const told = this.own.reduce((sum, { text }) => sum + text.length, 0);
    if (told < LONG_STORY_CHARS) return false;
    const added = this.lines.filter(({ kind }) => kind !== 'remove').length;
    return added < Math.min(LINES_ENOUGH, told / CHARS_PER_LINE);
  }

  /** Спорный срок в профиль не идёт: консультант спрашивает о нём одним вопросом. */
  private clarify(): string | undefined {
    if (this.request.clarified) return undefined;
    const asked = clean(this.output.clarify ?? '');
    if (asked.endsWith('?') && asked.length <= PROFILE_PACKAGE_CLARIFY_MAX) return asked;
    if (!this.conflict) return undefined;
    const { said, group } = this.conflict;
    const question =
      textLanguage(this.request.sentences.map(({ text }) => text).join(' ')) === 'en'
        ? `“${said}” is longer than the dates of “${group}”. Which is right?`
        : `«${said}» больше, чем длится «${group}» по датам. Как правильно?`;
    return question.length <= PROFILE_PACKAGE_CLARIFY_MAX ? question : undefined;
  }

  /** Модель убрала спорный срок сама: строка годится, но спросить о нём всё равно надо. */
  private noteDispute(sentences: readonly string[], dates: PlaceDates, group: string): void {
    const said = sentences
      .map((text) => longerThanPlace(text, dates, this.request.today))
      .find((span) => span !== null);
    if (said) this.conflict ??= { said, group };
  }

  /** Срок длиннее самого места: строка не вносится, пока кандидат не уточнит. */
  private contradicts(text: string, dates: PlaceDates, group: string): boolean {
    const said = longerThanPlace(text, dates, this.request.today);
    if (!said) return false;
    this.conflict ??= { said, group };
    this.refuse(`«${text.slice(0, 160)}»: срок «${said}» длиннее самого места, напиши без срока`);
    return true;
  }

  /** Число из рассказа, которого нет ни в одной правке, — потерянный факт, если это не слабое место. */
  private missedNumbers(): string[] {
    const written = quantityFacts(
      this.lines.map((line) => `${line.text} ${JSON.stringify(line.fields ?? {})}`).join('\n'),
    );
    const stands = quantityFacts(this.standing().join('\n'));
    const disputed = new Set(quantityFacts(this.conflict?.said ?? '').map(({ value }) => value));
    const told = toldBefore(this.request);
    return this.own.flatMap(({ key, text }) => {
      // «152-ФЗ» среди знаний и «на пять предложений» в просьбе — не потерянные результаты.
      if (this.knowledge.has(text) || asksForAbout(text)) return [];
      if (this.weak.has(key) || CHAT_TALK.test(text.replace(CHAT_TALK, ' '))) return [];
      const settled = told(key, text);
      const lost = quantityFacts(text.replace(CHAT_TALK, ' ')).filter(
        ({ value }) =>
          value > 3 &&
          !disputed.has(value) &&
          !settled(value) &&
          ![...written, ...stands].some((fact) => fact.value === value),
      );
      if (lost.length === 0) return [];
      const numbers = [...new Set(lost.map(({ value }) => value))].join(', ');
      return [`${key}: числа ${numbers} не вошли ни в одну правку`];
    });
  }

  /** Тексты профиля, которые пакет не меняет. */
  private standing(): string[] {
    const gone = new Set(this.lines.flatMap((line) => line.replacesMemoryIds ?? []));
    const changed = new Set(this.lines.map((line) => line.projectId));
    const abouts = this.lines.filter((line) => line.kind === 'about');
    const { about, places, projects } = this.request;
    return [
      ...about
        .map(({ text }) => text)
        .filter(
          (text) =>
            !abouts.some(({ aboutMode, previous }) => aboutMode === 'all' || previous === text),
        ),
      ...places.flatMap((place) =>
        place.lines.filter((line) => !gone.has(line.memoryId)).map(({ text }) => text),
      ),
      ...projects
        .filter(({ projectId }) => !changed.has(projectId))
        .map((project) => project.description),
    ];
  }

  /** Число прежней строки не должно пропасть, когда её заменяет новая. */
  private erasedNumbers(): string[] {
    const keptText = [...this.standing(), ...this.lines.map((line) => line.text)].join('\n');
    const kept = quantityFacts(keptText);
    return this.lines.flatMap((line) => {
      if (line.kind === 'remove' || line.kind === 'teamSize') return [];
      if (line.aboutMode === 'all' && this.aboutAsked) return [];
      const lost = [
        ...lostNumbers(line.previous ?? '', kept),
        ...lostSpans(line.previous ?? '', keptText),
      ];
      return lost.length > 0
        ? [`«${line.text.slice(0, 80)}»: верни из прежнего текста ${lost.join(', ')}`]
        : [];
    });
  }

  /** «n8n» из переписанного абзаца «О себе» не должно пропасть вместе с ним. */
  private erasedNames(): string[] {
    const kept = [...this.standing(), ...this.lines.map(({ text }) => text)].flatMap(nameTokens);
    return this.lines.flatMap((line) => {
      if (line.kind !== 'about' || line.aboutMode !== 'paragraph') return [];
      const lost = nameTokens(line.previous ?? '').filter(
        (name) => !kept.some((other) => sameName(other, name)),
      );
      return lost.length > 0 ? [`about: верни из прежнего абзаца ${lost.join(', ')}`] : [];
    });
  }

  /** Кандидат прямо попросил новый раздел — без него ответ неполный. */
  private missedAbout(): void {
    if (!this.aboutAsked || this.lines.some(({ aboutMode }) => aboutMode === 'all')) return;
    this.aboutRefused = true;
    this.refuse(
      `about: кандидат просит новый раздел целиком — mode "all", ${this.aboutAsked} предложений, до ${this.aboutAsked * ABOUT_SENTENCE_CHARS} знаков`,
    );
  }

  private evidence(from: readonly string[]): Evidence | null {
    const named = [...new Set(from.flatMap((key) => key.split(/[,\s]+/u)))];
    if (named.some((key) => this.foreign.has(key))) return null;
    const keys = named.filter((key) => this.story.has(key) || this.facts.has(key));
    if (keys.length === 0) return null;
    // Одной старой записи мало: без работодателя неизвестно, о каком деле она.
    if (!keys.some((key) => this.story.has(key) || this.placed.has(key))) return null;
    return {
      sentences: keys.flatMap((key) => this.story.get(key) ?? []),
      sourceFactIds: keys.flatMap((key) => this.facts.get(key)?.memoryId ?? []),
      weak: keys.every((key) => this.weak.has(key)),
    };
  }

  /** Слова, на которых стоит строка: названные предложения и записи. */
  private words(evidence: Evidence): string[] {
    const ids = new Set(evidence.sourceFactIds);
    return [
      ...evidence.sentences,
      ...this.placedFacts()
        .filter((fact) => ids.has(fact.memoryId))
        .map((fact) => fact.text),
    ];
  }

  /** Весь рассказ: названия кандидат часто даёт в одном предложении, а число — в соседнем. */
  private allWords(): string[] {
    return [
      ...this.story.values(),
      ...this.placedFacts().map((fact) => fact.text),
      ...editedTexts(this.request),
    ];
  }

  private placedFacts() {
    return this.request.facts.filter(({ key }) => this.placed.has(key));
  }

  /** Опирается ли строка на рассказ или старую запись, а не только на прежний текст профиля. */
  private cites(from: readonly string[]): boolean {
    return from
      .flatMap((key) => key.split(/[,\s]+/u))
      .some((key) => this.story.has(key) || this.facts.has(key));
  }

  /** Правка места или проекта держится на рассказе либо на записи, где это место названо. */
  private belongs(evidence: Evidence, owner: string): boolean {
    if (evidence.sentences.length > 0)
      return !evidence.sentences.every((said) => this.knowledge.has(said));
    return this.words(evidence).some((text) => namesOwner(text, owner));
  }

  /** Знание («GDPR») не становится сделанным на месте или в проекте. */
  private claimsKnowledge(text: string, profile: readonly string[]): boolean {
    const names = knownOnlyNames(text, [...this.story.values()], profile);
    if (names.length === 0) return false;
    this.refuse(
      `«${text.slice(0, 160)}»: ${names.join(', ')} кандидат назвал знанием, а не делом; оставь это в skills`,
    );
    return true;
  }

  private passes(
    text: string,
    evidence: Evidence,
    language: ProfileLanguage,
    profileText: readonly string[],
  ): boolean {
    const quote = `«${text.slice(0, 160)}»`;
    if (evidence.weak || WEAKNESS.test(text) || CHAT_TALK.test(text)) return false;
    if (speaksInFirstPerson(text) || FIRST_PERSON_VERB.test(text))
      return this.refuse(`${quote}: убери первое лицо`);
    if (this.gender && genders([text]).some((gender) => gender !== this.gender)) {
      return this.refuse(`${quote}: кандидат говорит о себе в другом роде`);
    }
    if (this.leaksLayout(text)) {
      this.layoutLeaked = true;
      return this.refuse(`${quote}: «параллельно» — просьба о разделах, напиши без неё`);
    }
    const written = textLanguage(text);
    if (written && written !== language) {
      return this.refuse(`${quote}: язык этого раздела — ${language}`);
    }
    // Ключи предложений модель иногда называет неполно, поэтому число ищется во всём рассказе.
    const sources = [...this.words(evidence), ...this.allWords(), ...profileText];
    const numbers = unsourcedQuantities(text, sources);
    if (numbers.length > 0) {
      return this.refuse(
        `${quote}: чисел ${numbers.map(({ value }) => value).join(', ')} нет в рассказе и профиле`,
      );
    }
    const names = unsourcedNames(text, sources);
    if (names.length > 0) {
      return this.refuse(`${quote}: названий ${names.join(', ')} нет в рассказе и профиле`);
    }
    if (arithmeticFails(text)) return this.refuse(`${quote}: числа противоречат друг другу`);
    return true;
  }

  /** «Параллельно» кандидат сказал только о том, как разложить профиль. */
  private leaksLayout(text: string): boolean {
    if (!PARALLEL.test(text)) return false;
    const said = [...this.story.values()].filter((own) => PARALLEL.test(own));
    return said.length > 0 && said.every((own) => LAYOUT_REQUEST.test(own));
  }

  private has(kind: PackageLine['kind'], experienceId: string): boolean {
    return this.lines.some((line) => line.kind === kind && line.experienceId === experienceId);
  }

  private refuse(problem: string): false {
    this.problems.push(problem);
    return false;
  }

  private add(line: Omit<PackageLine, 'id' | 'source' | 'sourceFactIds'>, evidence: Evidence) {
    const id = `l${this.lines.length + 1}`;
    this.lines.push({
      id,
      ...line,
      ...(textLanguage(line.text) === 'en' ? { text: withEnglishThousands(line.text) } : {}),
      ...(evidence.sentences.length > 0 ? { source: evidence.sentences.map(sourceMark) } : {}),
      sourceFactIds: evidence.sourceFactIds,
    });
    return id;
  }

  private about(): void {
    const { about: proposal } = this.output;
    if (!proposal?.text || (proposal.mode !== 'all' && proposal.mode !== 'paragraph')) return;
    const evidence = this.evidence(proposal.from);
    const { about, aboutLanguage } = this.request;
    const whole = proposal.mode === 'all' || about.length === 0;
    // Правка абзаца не повторяет соседние: модель иногда присылает раздел целиком.
    const others = whole ? [] : about.filter(({ key }) => key !== proposal.paragraph);
    const text = proposal.text
      .split('\n')
      .map(clean)
      .filter(
        (line) => line && !others.some((paragraph) => saysTheSame(clean(paragraph.text), line)),
      )
      .join('\n');
    const current = about.map((paragraph) => paragraph.text).join('\n');
    if (!evidence || text.length < LINE_MIN || text.length > ABOUT_MAX || text === current) return;
    if (this.aboutAsked && (WEAKNESS.test(text) || CHAT_TALK.test(text)))
      this.refuse('about: убери слабые места и разговорные обороты');
    if (!this.passes(text, evidence, aboutLanguage, this.profileText())) return;
    if (this.aboutMisfits(text)) return;
    if (whole) this.wholeAbout(text, current, evidence);
    else
      this.aboutParagraph(
        text,
        about.find(({ key }) => key === proposal.paragraph)?.text,
        evidence,
      );
  }

  /** Не то, о чём просили: длиннее, со списком технологий или со знанием, приписанным делу. */
  private aboutMisfits(text: string): boolean {
    if (longestList(text) > ABOUT_LIST_MAX) {
      this.aboutRefused = true;
      return !this.refuse(
        'about: перечень технологий оставь в skills, здесь назови две-три главные',
      );
    }
    const limit = this.aboutAsked;
    if (
      limit &&
      (sentenceCount(text) > limit + 1 || text.length > (limit + 1) * ABOUT_SENTENCE_CHARS)
    ) {
      this.aboutRefused = true;
      return !this.refuse(`about: кандидат просит не больше ${limit} предложений`);
    }
    const owners = this.ownerNames();
    return sentencesOf(text)
      .filter((said) => tellsDoing(said) || owners.some((owner) => said.includes(owner)))
      .some((said) => this.claimsKnowledge(said, this.profileText()));
  }

  private ownerNames(): string[] {
    const { places, projects } = this.request;
    return [
      ...places.map(({ employer }) => employer),
      ...projects.map(({ name }) => name),
      ...this.output.places.map((place) => place.new?.employer ?? ''),
      ...this.output.projects.map(({ name }) => name ?? ''),
    ].filter((name) => name.length > 2);
  }

  /** Новый текст целиком не стирает прежние достижения: тогда правится один абзац. */
  private wholeAbout(text: string, current: string, evidence: Evidence): void {
    const lost = lostNumbers(current, quantityFacts(text));
    const best = lostNumbers(current, []);
    if (this.aboutAsked && best.length > 0 && lost.length === best.length) {
      this.aboutRefused = true;
      // Просьбу исполняем и без старых чисел: «8 лет в рознице» — не достижение, раздел остаётся.
      this.refuse(`about: сохрани два-три сильных достижения с числами: ${best.join(', ')}`);
    }
    if (lost.length > 0 && !this.aboutAsked) {
      this.aboutRefused = true;
      this.refuse(
        `about: пропали ${lost.join(', ')} из прежнего текста; дай mode "paragraph" и один абзац`,
      );
      return;
    }
    const previous = current ? { previous: current } : {};
    this.add({ kind: 'about', group: '', text, aboutMode: 'all', ...previous }, evidence);
  }

  private aboutParagraph(text: string, previous: string | undefined, evidence: Evidence): void {
    if (previous === undefined) {
      this.add({ kind: 'about', group: '', text, aboutMode: 'add' }, evidence);
      return;
    }
    // Маркер списка у абзаца кандидата остаётся.
    const next = (/^\s*[•*–—-]\s+/u.exec(previous)?.[0] ?? '') + text;
    if (previous === next) return;
    this.add({ kind: 'about', group: '', text: next, aboutMode: 'paragraph', previous }, evidence);
  }

  /** Тексту «О себе» источником служит и остальной профиль: он сводит уже подтверждённое. */
  private profileText(): string[] {
    const { about, places, projects, headline } = this.request;
    return [
      headline,
      ...about.map(({ text }) => text),
      ...places.flatMap((place) => [
        `${place.title} ${place.employer} ${place.period} ${place.teamSize ?? ''}`,
        ...place.lines.map(({ text }) => text),
      ]),
      ...projects.map((project) => `${project.name} ${project.url} ${project.description}`),
    ];
  }

  private places(): void {
    for (const proposal of this.output.places) {
      const known = this.request.places.find(({ key }) => key === proposal.place);
      const target = known
        ? { id: known.experienceId, group: known.employer || known.title, place: known }
        : this.newPlace(proposal);
      if (!target) continue;
      const { place, dates = place ?? {}, ...link } = target;
      this.placeLines(proposal, link, place, dates);
      this.team(proposal, link, place);
      this.tools(proposal, link, place);
    }
  }

  private readonly created = new Map<string, NewPlaceLink>();

  private newPlace(proposal: PackageOutput['places'][number]): NewPlaceLink | null {
    const made = this.created.get(proposal.place) ?? this.describedPlace(proposal);
    if (made) this.created.set(proposal.place, made);
    return made;
  }

  private describedPlace(proposal: PackageOutput['places'][number]): NewPlaceLink | null {
    const evidence = proposal.new ? this.evidence(proposal.new.from) : null;
    if (!proposal.new || !evidence) return null;
    const employer = clean(proposal.new.employer ?? '').slice(0, LABEL_MAX);
    const title = this.ownTitle(clean(proposal.new.title ?? '').slice(0, LABEL_MAX), evidence);
    const twin = this.request.places.find(
      (place) =>
        nameKey(place.employer) === nameKey(employer) && nameKey(place.title) === nameKey(title),
    );
    if (twin) {
      return { id: twin.experienceId, group: twin.employer || twin.title, place: twin };
    }
    if (!employer && !title) return null;
    const names = unsourcedNames(`${title}, ${employer}`, this.allWords());
    if (names.length > 0) {
      this.refuse(`новое место «${employer}»: названий ${names.join(', ')} нет в рассказе`);
      return null;
    }
    const group = employer || title;
    const dates = this.dates(proposal.new);
    const twinId = sameNewPlace(this.lines, title, employer, dates.startDate);
    if (twinId) return [...this.created.values()].find(({ id }) => id === twinId) ?? null;
    const text = [title, employer].filter(Boolean).join(' · ');
    const lineId = this.add(
      { kind: 'place', group, text, fields: { title, employer, ...dates } },
      evidence,
    );
    return { id: lineId, group, dependsOn: lineId, dates, place: undefined };
  }

  /** Должность соседнего места кандидат новому не давал: «я его основатель» — это «Founder». */
  private ownTitle(title: string, evidence: Evidence): string {
    const copied = this.request.places.some((place) => nameKey(place.title) === nameKey(title));
    const said = stems([...this.story.values()].join(' '));
    if (!copied || !/[\s,]/u.test(title) || stems(title).every((stem) => said.includes(stem)))
      return title;
    const founder = founderTitle(evidence.sentences.join(' '), this.newPlaceLanguage());
    if (!founder)
      this.refuse(`новое место: должность «${title}» — с другого места, возьми её из рассказа`);
    return founder ?? title;
  }

  /** Год даты должен звучать в рассказе; у текущего дела окончания нет. */
  private dates(value: { start?: string | null; end?: string | null; current?: boolean | null }) {
    const sources = this.allWords();
    const checked = (date: string | null | undefined) => {
      const match = /^(\d{4})(?:-(0[1-9]|1[0-2]))?$/u.exec(date ?? '');
      return match && unsourcedQuantities(match[1]!, sources).length === 0 ? match[0] : undefined;
    };
    const [startDate, endDate] = [checked(value.start), checked(value.end)];
    const current = Boolean(value.current) && !endDate;
    return {
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
      ...(current ? { current } : {}),
    };
  }

  private placeLines(
    proposal: PackageOutput['places'][number],
    link: PlaceLink,
    place: PackagePlace | undefined,
    dates: PlaceDates,
  ): void {
    const language = place?.language ?? this.newPlaceLanguage();
    const own = place?.lines ?? [];
    const movable = this.movableTo(link, place);
    for (const item of proposal.lines) {
      const replaced = this.replacedBy(item.replaces ?? [], [...own, ...movable]);
      // Перенесённая строка стоит на тексте профиля, слов рассказа у неё может не быть.
      const moved = replaced.length > 0 && !this.cites(item.from);
      const evidence = this.evidence(item.from) ?? (moved ? NO_EVIDENCE : null);
      const text = sentence(item.text);
      if (!evidence || text.length < LINE_MIN || text.length > LINE_MAX) continue;
      const others = own.filter((line) => !replaced.includes(line));
      if (others.some((line) => saysTheSame(line.text, text))) continue;
      if (replaced.length === 1 && own.includes(replaced[0]!) && replaced[0]!.text === text)
        continue;
      // Одно дело не стоит под двумя местами: остаётся то, где модель назвала его первым.
      if (writtenBefore(this.request, this.lines, text, link.id)) continue;
      if (replaced.length === 0 && retellsLayout(text, evidence.sentences)) continue;
      const known = [...own, ...replaced].map((line) => line.text);
      if (!moved && !this.belongs(evidence, place?.employer ?? link.group)) continue;
      if (!this.passes(text, evidence, language, known)) continue;
      if (this.claimsKnowledge(text, known)) continue;
      if (this.contradicts(text, dates, link.group)) continue;
      if (this.losesScale(text, replaced)) continue;
      this.noteDispute(evidence.sentences, dates, link.group);
      replaced.forEach((line) => this.taken.add(line.memoryId));
      this.add(
        {
          kind: 'result',
          group: link.group,
          text,
          experienceId: link.id,
          ...(link.dependsOn ? { dependsOn: link.dependsOn } : {}),
          ...(replaced.length > 0
            ? {
                previous: replaced.map((line) => line.text).join('\n'),
                replacesMemoryIds: replaced.map((line) => line.memoryId),
              }
            : {}),
        },
        evidence,
      );
    }
  }

  /** Короткий итог вместо нескольких строк держится на их числах; без них остаются прежние строки. */
  private losesScale(text: string, replaced: readonly PackagePlaceLine[]): boolean {
    const numbers = missingScale(text, replaced);
    if (numbers.length === 0) return false;
    this.weakSummaries.push({
      problem: `«${text.slice(0, 160)}»: итог вместо ${replaced.length} строк напиши с самыми сильными числами из них: ${numbers.join(', ')}`,
      ids: replaced.map((line) => line.memoryId),
    });
    return true;
  }

  private replacedBy(keys: readonly string[], lines: readonly PackagePlaceLine[]) {
    return keys.flatMap((key) => {
      const line = lines.find((candidate) => candidate.key === key);
      return line && !this.taken.has(line.memoryId) ? [line] : [];
    });
  }

  /** Чужие строки переходят только к месту, которое кандидат заводит или называет в рассказе. */
  private movableTo(link: PlaceLink, place: PackagePlace | undefined): PackagePlaceLine[] {
    const employer = nameKey(place?.employer ?? '');
    const named =
      employer.length > 0 && nameKey([...this.story.values()].join(' ')).includes(employer);
    if (!link.dependsOn && !named) return [];
    return this.request.places.filter((other) => other !== place).flatMap((other) => other.lines);
  }

  private newPlaceLanguage(): ProfileLanguage {
    return this.request.places[0]?.language ?? this.request.aboutLanguage;
  }

  private team(
    proposal: PackageOutput['places'][number],
    link: PlaceLink,
    place: PackagePlace | undefined,
  ): void {
    const evidence = proposal.team ? this.evidence(proposal.team.from) : null;
    const size = proposal.team?.size ?? 0;
    if (!evidence || evidence.weak || !Number.isInteger(size) || size < 1 || size > 100_000) return;
    if (size === place?.teamSize || this.has('teamSize', link.id)) return;
    if (!this.belongs(evidence, place?.employer ?? link.group)) return;
    if (unsourcedQuantities(String(size), this.words(evidence)).length > 0) return;
    this.add(
      {
        kind: 'teamSize',
        group: link.group,
        text: String(size),
        experienceId: link.id,
        ...(link.dependsOn ? { dependsOn: link.dependsOn } : {}),
        ...(place?.teamSize ? { previous: String(place.teamSize) } : {}),
      },
      evidence,
    );
  }

  private tools(
    proposal: PackageOutput['places'][number],
    link: PlaceLink,
    place: PackagePlace | undefined,
  ): void {
    const evidence = proposal.tools ? this.evidence(proposal.tools.from) : null;
    if (!evidence || evidence.weak || this.has('tools', link.id)) return;
    if (!this.belongs(evidence, place?.employer ?? link.group)) return;
    const have = new Set((place?.tools ?? []).map(nameKey));
    const names = (proposal.tools?.names ?? []).map(clean).filter((name) => {
      const key = nameKey(name);
      if (!key || have.has(key) || name.length > SKILL_MAX || /[;,]/u.test(name)) return false;
      if (unsourcedNames(name, this.allWords()).length > 0) return false;
      have.add(key);
      return true;
    });
    if (names.length === 0) return;
    this.add(
      {
        kind: 'tools',
        group: link.group,
        text: names.join(', '),
        experienceId: link.id,
        ...(link.dependsOn ? { dependsOn: link.dependsOn } : {}),
      },
      evidence,
    );
  }

  private projects(): void {
    const seen = new Set<string>();
    for (const proposal of this.output.projects) {
      const evidence = this.evidence(proposal.from);
      const description = sentence(proposal.description);
      const url = httpsUrl(proposal.url, this.allWords());
      const name = clean(proposal.name ?? '').slice(0, LABEL_MAX);
      const known =
        this.request.projects.find(({ key }) => key === proposal.project) ??
        this.request.projects.find((project) => sameProject(project, name, url));
      const id = known?.projectId ?? nameKey(name);
      if (!evidence || !id || seen.has(id) || description.length < LINE_MIN) continue;
      if (known && known.description === description) continue;
      const profile = known ? [known.name, known.description, known.url] : [];
      if (!this.belongs(evidence, known?.name ?? name)) continue;
      if (!this.passes(description, evidence, this.request.projectLanguage, profile)) continue;
      if (this.claimsKnowledge(description, profile)) continue;
      if (!known && unsourcedNames(name, this.allWords()).length > 0) continue;
      seen.add(id);
      const employer = this.projectEmployer(proposal.employer);
      this.add(
        {
          kind: 'project',
          group: known?.name ?? name,
          text: description,
          ...(known ? { projectId: known.projectId, previous: known.description } : {}),
          fields: {
            name: known?.name ?? name,
            ...(employer && this.placesProject(employer, known?.employer) ? { employer } : {}),
            ...(url && !known?.url ? { url } : {}),
            ...(known?.period ? {} : this.dates(proposal)),
          },
        },
        evidence,
      );
    }
  }

  /** Проект переходит к другому месту, только если кандидат завёл его этим рассказом. */
  private placesProject(employer: string, known: string | undefined): boolean {
    if (!known) return true;
    const created = this.lines.some(
      (line) => line.kind === 'place' && line.fields?.employer === employer,
    );
    return created && nameKey(known) !== nameKey(employer);
  }

  /** Работодатель проекта — только место профиля или место этого пакета. */
  private projectEmployer(value: string | null | undefined): string | undefined {
    const key = nameKey(value ?? '');
    if (!key) return undefined;
    const known = this.request.places.find((place) => nameKey(place.employer) === key)?.employer;
    return (
      known ??
      this.lines.find(
        (line) => line.kind === 'place' && nameKey(line.fields?.employer ?? '') === key,
      )?.fields?.employer
    );
  }

  private skills(): void {
    const said = this.allWords().join('\n');
    const have = this.request.skills.flatMap((name) => [name, ...splitSkill(name, said)]);
    for (const skill of this.output.skills) {
      const evidence = this.evidence(skill.from);
      if (!evidence || evidence.weak) continue;
      for (const name of splitSkill(clean(skill.name).replace(/\.$/u, ''), said)) {
        if (!this.newSkill(name, have)) continue;
        have.push(name);
        this.add({ kind: 'skill', group: '', text: name }, evidence);
      }
    }
  }

  private newSkill(name: string, have: readonly string[]): boolean {
    if (!nameKey(name) || name.length > SKILL_MAX) return false;
    if (have.some((other) => sameSkill(other, name))) return false;
    if (WEAKNESS.test(name) || unsourcedNames(name, this.allWords()).length > 0) return false;
    // Названия технологий латиницей стоят и в русском профиле; русский навык в английском — нет.
    return textLanguage(name) !== 'ru' || this.request.skillLanguage !== 'en';
  }

  private wishes(): void {
    for (const wish of this.output.wishes) {
      const evidence = this.evidence(wish.from);
      const text = clean(wish.text);
      if (!evidence || text.length < 3 || text.length > LINE_MAX) continue;
      if (this.lines.some((line) => line.kind === 'wish' && saysTheSame(line.text, text))) continue;
      if (unsourcedQuantities(text, this.allWords()).length > 0) continue;
      const wishKind =
        wish.kind === 'constraint' ? ('constraint' as const) : ('preference' as const);
      this.add({ kind: 'wish', group: '', text, wishKind }, evidence);
    }
  }

  /** Убирается только запись из беседы, которую не заменила другая строка. */
  private removals(): void {
    const replaced = new Set(this.lines.flatMap((line) => line.replacesMemoryIds ?? []));
    // Слабое место в профиле не остаётся, даже если модель про него забыла.
    const weak = this.request.places.flatMap((place) =>
      place.lines.filter((line) => line.raw && WEAKNESS.test(line.text)).map((line) => line.key),
    );
    for (const key of new Set([...this.output.remove, ...weak])) {
      const place = this.request.places.find((item) => item.lines.some((line) => line.key === key));
      const line = place?.lines.find((item) => item.key === key);
      if (!place || !line || !line.raw || replaced.has(line.memoryId)) continue;
      this.add(
        {
          kind: 'remove',
          group: place.employer || place.title,
          text: '',
          previous: line.text,
          experienceId: place.experienceId,
          replacesMemoryIds: [line.memoryId],
        },
        { sentences: [], sourceFactIds: [], weak: false },
      );
    }
  }
}

interface PlaceLink {
  readonly id: string;
  readonly group: string;
  readonly dependsOn?: string;
}

interface NewPlaceLink extends PlaceLink {
  readonly dates?: PlaceDates;
  readonly place: PackagePlace | undefined;
}

export function checkPackageOutput(request: PackageRequest, output: PackageOutput): PackageCheck {
  return new PackageChecker(request, output).run();
}
