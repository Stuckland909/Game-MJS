import { planOrders } from '../core/ai';
import { applyCallings, callingSheet, callingsFor, callingTitle, castCommander, castDef, fixedCalling, mergeCallings, readyCalling, soundParty, specsOf, unchosen, validCalling, companionTraits, type Calling, type Callings, seatAlias, seatOfCommander, starterCommander, starterOf, withStarters } from '../core/calling';
import { spokenLines, winLine, type Voice } from '../core/voice';
import { activeUnits, getUnit, isActive, moveAllowance, pathTo, reachable, seesUnit, terrainAt, unitAt, visibleHexes } from '../core/board';
import { beatLine, pick } from '../core/chronicler';
import { closedWhy, openClassFor, kinOf, buildBattle, HERO_TEMPLATE_ID, raceOf, takeSpec, KIT_NAMES, KIT_SLOTS, tierMods, type KitSlot, classOf, defaultParty, partyRoom, hasJoined, joinsAfter, nextToJoin, suggestedParty, declaredSpec, derive, fitGear, heroTemplate, validParty, FORM_LEVELS, levelOf, LEVEL_CAP, needsSpec, bondChoices, bondOf, canBond, DRAGON_TALENT, type BondChoice, openOptions, pendingTalents, quickStartSheet, specOf, STAT_KEYS, STAT_NAMES, talentTiers, XP_PER_LEVEL, type Sheet } from '../core/character';
import { abilitiesOf, ability, chargesLeft, createGame, hitDamage, reachOf, replay, resolveTurn, RULES_VERSION, sightOf, template, type Content, type GameOptions } from '../core/game';
import { distance, fromKey, key } from '../core/hex';
import { decodeProfile, encodeProfile, newProfile, recordResult, SLOT_COUNT, takeSpoils, type Profile, type XpAward } from '../core/save';
import type { BattleSave, MissionData } from '../core/schemas';
import { MAX_SCORES, parseScores, sameScore, weekBoard, type ScoreEntry } from '../core/hall';
import { dispatchFor, weekId, type Dispatch } from '../core/dispatch';
import { confirmScore, coopSeat, encodeScore, kindOf, LINK_KEY, pack, packOrders, POST_PREFIX, postBattle, readPostGame, replayPost, stepPost, toSeat, fromSeat, unpack, unpackOrders, type PostBattle, type PostDeps, type PostGame } from '../core/post';
import { DIFFICULTY_MULTIPLIER, objectiveMet, scoreBattle, type ScoreBreakdown } from '../core/score';
import { STYLE_NAMES, styleOf } from '../core/style';
import { buildDuel, COOP_PARTY_SIZE, duelResult, DUEL_PARTY_SIZE, flipState, readyHero, RIVAL_TEMPLATE_ID, type Duellist } from '../core/duel';
import { compare, gearOf, rollDrops, rollSpoils, takeGear, tierOdds, wear, type Drop } from '../core/loot';
import { awardCoop, coopKey, coopOnly, type CoopAward } from '../core/coop';
import { gambitTurns, gambitWon, offeredGambit, shapeBattle, type Gambit } from '../core/wager';
import { TERRAIN_CODES, type AbilityDef, type Difficulty, type Effect, type GameEvent, type GameState, type Order, type Unit } from '../core/types';
import personal from '../config/personal.json';
import quotes from '../config/quotes.json';
import { bookOne, chronicler, content as baseContent, duelMission, dungeons, findMission, gameData, missions, roster, tutorialMission } from '../config';
import { isSkirmish, skirmishId } from '../core/skirmish';
import { renderBoard } from './board';
import { inHand } from './hand';
import { abilityLine, bannerOf, cleanName, creatorAction, modsText, newDraft, refitDraft, sheetSummary, viewCreator, type Draft } from './creator';
import { badge } from './crest';
import { viewCampaign, viewMarch } from './campaign';
import { afterRoom, BOSS_ROOM, carryInto, clearKey, isDungeon, parseRoomId, ROOM_COUNT, runRoomId, runTotal, startRun, type Run } from '../core/dungeon';
import { artUrl, fieldFor, handStyle, mountPicture, placeArt, titleArt } from './art';
import { castGender, chroniclerImg, companionPicture, figureTile, heroPicture, installPictureFallback, pathHasLook, pictureCard, shownGender, warmCast } from './portrait';
import { tierForLevel, turnView, type ChroniclerPose, type Gender, type Portrait, type TierId, type ViewId } from '../core/portraits';
import { bredDue, bredMounts, BRED_TIER, featProgress, noteFeats, rareEarned, rareMounts, RARE_TIER, type BattleFacts } from '../core/mounts';
import { arrive, canPortal, placesOf, routeTo, travelOf, type Route } from '../core/travel';
import { clashChoices, clashFoes, clashFriends, clashOrder, clashOrders, cycleFoe, cycleFriend, exchangeOf, firstChoice, friendInNeed, heroOf, taunter, type Exchange } from '../core/clash';
import { viewClash, type ClashScene } from './clash';
import { viewHall } from './hall';
import { viewHome, viewMore, type HomeView } from './home';
import { viewSelect } from './select';
import { stageFigure } from './creator-board';
import { icon, portrait, dock, roleMark, bigButton } from './kit';
import { companyEditor, viewCompany, type CompanyView } from './company';
import { lastSeat, plainCalling, rememberSeat, rememberSeatCalling, seatCallings } from './seats';
import { viewTogether, viewWho, type WhoChoice, type WhoSeat } from './together';
import { figureList, figureOf, type MusterEdit } from './muster';
import { initOnline, onlineAction, onlineOffer, onlineOn, onlineRoomLive, onlineSend, viewOnline, type OnlineView } from './online';
import { WARBAND_MAX, WARBAND_MIN, advanceWarband, claimWarband, openSeatName, mergeWarband, newWarbandId, openSeats, packWarband, readWarband, replayWarband, sealWarband, seatStanding, seatTemplateId, startWarband, warbandBattle, warbandMates, warbandSeat, sameWarband, type WarbandBattle, type WarbandGame, type WarbandSeat } from '../core/warband';
import { bandName, goodBandName, loadBands, nameList, saveBands, shareBox, viewBandList, viewBandMuster, viewBandPost, viewBandWait, type BandRec, type SeatLine } from './band';
import { cueForAction, cuesFor, play, playAll, setSound, type Cue } from './sound';
import { activeProfile, firstEmptySlot, load, setActive, slots, store, STORE, writeProfile } from './store';
import { deviceId, forgetKey, keepKey, readVisits, savedKey, sendVisit, viewVisits, visitsOn, type VisitLine, type VisitMode } from './visits';
import { DAMAGE_LABEL, esc, fill, grid, PASSIVE_TEXT, reportLines, statusTag } from './text';

type Screen = 'dedication' | 'title' | 'pick' | 'muster' | 'slots' | 'creator' | 'sheet' | 'code' | 'briefing' | 'battle' | 'debrief' | 'simulated' | 'duel-setup' | 'handover' | 'duel-end' | 'band-setup' | 'band-muster' | 'band-wait' | 'post' | 'dispatch' | 'march' | 'dungeons' | 'settings' | 'letter' | 'hall' | 'campaign' | 'more';

interface Settings {
  reducedMotion: boolean;
  sound: boolean;
  showThreat: boolean;
  hints: boolean;
  /** Tell the game's server when it is opened and when a battle begins or ends. See visits.ts. */
  shareVisits: boolean;
}

interface Report {
  turn: number;
  lines: string[];
  opener: string;
  /** An unannounced word from the Chronicler, written in the margin. */
  aside?: string;
  /** What the turn sounds like, for a player who has turned sound on. */
  cues?: Cue[];
}

interface App {
  /** A new game: the name typed and the figure picked. Nothing is picked until the player picks it. */
  /** Character select: the class figure, the people, the path and the name picked so far, and the level the stage previews. */
  pick?: {
    slot: number;
    name: string;
    look?: string | undefined;
    raceId?: string | undefined;
    specId?: string | undefined;
    tier?: TierId | undefined;
    gender?: Gender | undefined;
    /** The first step picks a people and a class. The second picks a path and a name. */
    step?: 'who' | 'path' | undefined;
    /** The side of the figure the stage shows. */
    view?: ViewId | undefined;
    /** One sentence the board says once: why a closed class did not select, or what the choice fell to. */
    said?: string | undefined;
    /** Opened from a seat in shared play: the new commander takes that seat. */
    band?: boolean | undefined;
  };
  /** The company chooses: the row that is open, and what is picked so far for each one, before it is enough to save. */
  muster?: { open?: string | undefined; draft: Record<string, MusterEdit>; tier?: TierId | undefined; opening?: boolean | undefined; view?: ViewId | undefined; said?: string | undefined };
  /** Where the game goes once the company has chosen. */
  afterMuster?: (() => void) | undefined;
  /** The tier whose new look the Chronicler has already presented on this debrief. */
  tierSeen?: TierId;
  screen: Screen;
  difficulty: Difficulty;
  mission?: MissionData;
  game?: GameState;
  orders: Map<string, Order>;
  history: Order[][];
  selectedId?: string;
  inspectId?: string;
  abilityChoice: Map<string, string>;
  /** True while the player is picking a hex for a hex-target ability. */
  aiming: boolean;
  report?: Report;
  /** The first-person clash, while the player fights one. It is a view of the battle, so it is never saved. */
  clash?: {
    foeId: string;
    last?: Exchange;
    /** The name of the enemy the last exchange was fought against. The player may have turned to another since. */
    lastName?: string;
    lines?: string[];
    fresh?: boolean;
    /** The friend the commander has turned to, for heals and shields. Without one, aid goes to the commander. */
    friendId?: string;
    /** The name of the friend the last exchange's aid went to. */
    lastFriend?: string;
    /** The ability chosen on the action bar. An empty id is "hold your ground". */
    slot?: string;
    /** The player has just chosen a slot and is reading it, so its words come before the last exchange. */
    reading?: boolean;
  };
  hintTurnDismissed: number;
  score?: ScoreBreakdown;
  xp?: XpAward;
  settings: Settings;
  /** Options the current battle was created with. Replays need the same ones. */
  opts: GameOptions;
  draft?: Draft;
  code?: { slot: number; mode: 'export' | 'import'; msg?: string; ok?: boolean };
  confirmDelete?: number;
  notice?: string;
  /** Companions chosen for the battle in hand. */
  party: string[];
  partyOpen: boolean;
  /** True for the tutorial: no experience, no score, nothing saved. */
  practice: boolean;
  /** Unannounced Chronicler moments used so far this battle. Two at most. */
  asides: string[];
  hallFilter: string;
  /** Spy tokens spent this battle, and whether the next tap on an enemy spends one. */
  spies: { turn: number; unitId: string }[];
  /** Pass and play: the commanders chosen, and the duel in hand. */
  duelSetup?: {
    level: number;
    heroes: [string, string];
    parties: [string[], string[]];
    /** Pass and play on this device, or a duel or co-op battle by post. */
    mode: 'local' | 'duel' | 'coop';
    /** By post: the challenge being answered. Without one, this player is the challenger. */
    join?: PostGame;
    /** Co-op: the mission to share. */
    missionId?: string;
  };
  /** The warband: a setup in hand (a host making a game, or a player opening an invite), and the game this device is in. */
  bandSetup?: { n: number; names: string[]; missionId: string; hero: string; mate?: string; join?: { game: WarbandGame; seat?: number }; msg?: string; saved?: boolean };
  band?: BandRec;
  /** A link this device should post before play goes on: it took the last seat, its seal resolved the turn, or the player asked to share. */
  bandStep?: 'joined' | 'resolved' | 'caught' | 'share';
  /** This device's seal resolved the turn, so the others wait on its link. Shown once the report is read. */
  bandOwes?: boolean | 'link';
  /** One line about the last link opened: nothing new in it, or a seat that went to someone else. */
  bandNote?: string;
  duel?: {
    players: [Duellist, Duellist];
    /** The real field. The second player sees a mirrored copy of it. */
    state: GameState;
    /** Who holds the device: 0 or 1. */
    turn: 0 | 1;
    /** The first player's sealed orders, waiting for the second. */
    sealed?: Order[];
    /** The last turn's report for each player, until read. */
    reports: [Report | undefined, Report | undefined];
    /** Play by post: the game as the codes carry it. `turn` is then this device's seat for the whole game. */
    post?: { kind: 'duel' | 'coop'; game: PostGame; battle: PostBattle; unsent?: boolean };
    /** The warband battle. Both players are this device's own commander, and the seat is app.band's. */
    band?: { battle: WarbandBattle };
  };
  /** Play by post: a code ready to send, and the word on the last code opened. */
  post?: { out?: { title: string; about: string; code: string }; msg?: string; ok?: boolean; copied?: string; /** A warband game with no seat for this device: the message is followed by a next step. */ full?: boolean };
  /** What the co-op battle just ended paid this device's commander. Kept by the game's key so it is worked out once. */
  coopPaid?: { key: string; name?: string; award?: CoopAward; state: 'paid' | 'already' | 'no-commander' };
  /** Set while the battle in hand is the Weekly Dispatch: the week it belongs to. */
  dispatch?: string;
  /** How the dungeon room just fought left the delve: gone deeper, cleared or lost. */
  delve?: { dungeonId: string; room: number; cleared?: number; lost?: boolean };
  /** Asked once before a delve in progress is given up. */
  confirmAbandon?: boolean;
  /** The mission the company is about to march to. */
  march?: string;
  /** The score entry of the battle just won, kept so it can be shared. */
  lastScore?: ScoreEntry;
  /** True when the bot commanded this battle. The turn reports are kept to be read afterwards. */
  simulated?: boolean;
  simReports?: Report[];
  /** Gear the last battle's enemies dropped, with how each piece compared to what was held. */
  loot?: (Drop & { status: ReturnType<typeof compare> })[];
  /** Rare mounts earned by the battle just won. */
  rare?: string[];
  /** Companions the battle just won brought to the company. */
  joined?: string[];
  /** Mounts bred by the peoples that the commander's level has just earned. */
  bred?: string[];
  /** Wild beasts tamed in the battle just won. */
  tamed?: string[];
  /** The Chronicler's choice taken for this battle and the wager accepted, by id. */
  choice?: string;
  gambit?: string;
  spying: boolean;
}

/** Content for the battle in hand: ready-made units plus the hero built from the active sheet. */
let content: Content = baseContent;

/** The company's callings. Each of the six stands ready: a choice made, or the starter. */
/** A commander is being picked for a game played together: the warband's seat picker, or the page for a duel or co-op. */
const sharedPick = (): boolean => !!app.bandSetup || app.screen === 'duel-setup';
const callingsOf = (): Callings | undefined => {
  const p = activeProfile();
  // At the seat picker a device needs no save. What it last played each of the family as stands first, then the save's choices, then the starters.
  if (sharedPick()) return withStarters(gameData, { ...(p?.callings ?? {}), ...seatCallings(gameData) });
  return p ? withStarters(gameData, p.callings) : undefined;
};
let fielded: { key: string; content: Content } | undefined;
/** The ready-made units as this save fields them: every companion who chose, rebuilt from the calling picked. */
function fieldBase(): Content {
  const k = callingsOf();
  const key = k ? JSON.stringify(k) : '';
  if (!fielded || fielded.key !== key) fielded = { key, content: applyCallings(baseContent, gameData, k) };
  return fielded.content;
}
/** The companions of this save who have yet to choose. Without a save nobody is waiting: nobody can march either. */
const yetToChoose = (): string[] => (activeProfile() ? unchosen(gameData, callingsOf()) : []);
/** A companion who chooses can take the field only once a calling is picked. */
const canField = (c: { templateId: string; chooses?: boolean | undefined }): boolean => !c.chooses || (!!callingsOf()?.[c.templateId] && !yetToChoose().includes(c.templateId));
const fieldRoster = (): typeof roster => roster.filter(canField);
/**
 * The companions a save marches with: those who can take the field and have joined its company.
 * Seven join one by one as the campaign is won. Play with or against another person offers everyone.
 */
const marchRoster = (): typeof roster => fieldRoster().filter((c) => hasJoined(c, activeProfile()?.wins) && !isCommander(c.templateId, activeProfile()?.sheet.name));
/** The name a companion is seen under on the field, where it is not their own: the Ally's seat is seen as its starter. */
const seenAs = (id: string): string | undefined => seatAlias(gameData, id, callingsOf()?.[id]);
/** True when a companion would stand on the field as a second one of a commander: the same name, or seen under it. */
const isCommander = (id: string, commander: string | undefined): boolean => {
  const name = commander?.trim().toLowerCase();
  return !!name && [baseContent.templates[id]?.name, seenAs(id)].some((x) => x?.toLowerCase() === name);
};
/** Why some of the family are missing from a picker. No one is fielded before a player has chosen for them. */
function waitingNote(): string {
  const ids = roster.filter((c) => !canField(c)).map((c) => baseContent.templates[c.templateId]?.name ?? c.templateId);
  if (!ids.length) return '';
  const names = ids.length === 1 ? ids[0]! : `${ids.slice(0, -1).join(', ')} and ${ids[ids.length - 1]}`;
  return activeProfile()
    ? `${names} ${ids.length === 1 ? 'has' : 'have'} yet to choose a calling, so cannot be picked here. Choose for them under Your company on the title screen.`
    : `${names} choose their callings at the start of a campaign. Until this device holds a commander, they cannot be picked here.`;
}
/** A battle or a delve in hand fixes the company as it stands. */
/** A save's company stands still while its battle is in hand. A calling picked at the seat picker is kept on the device, not in the save, so it is free. */
const musterLocked = (): boolean => !sharedPick() && (!!activeProfile()?.battle || !!activeProfile()?.dungeon);

const DEFAULT_NAME = typeof personal.playerName === 'string' && personal.playerName ? personal.playerName : 'Mark';
const heroName = (): string => (app.duel ? app.duel.players[app.duel.turn].name : (activeProfile()?.sheet.name ?? DEFAULT_NAME));
const banner = (): { colour: string; crest: string } => {
  if (app.duel) return bannerOf(app.duel.players[app.duel.turn].sheet);
  const p = activeProfile();
  return p ? bannerOf(p.sheet) : { colour: '#d4a84b', crest: 'star' };
};

/** "Human Wizard" or, once specialised, "Human Arcane Wizard". */
function calling(sheet: Sheet): string {
  const race = raceOf(gameData, sheet.raceId);
  const cls = classOf(gameData, sheet);
  const spec = specOf(gameData, sheet);
  return `${race?.name ?? ''} ${spec ? `${spec.name} ` : ''}${cls.name}`.trim();
}

/** "Declared path: Arcane, taken up at level 10." Empty once the specialisation is held, or where none was declared. */
function pathLine(sheet: Sheet): string {
  const path = sheet.specId ? undefined : declaredSpec(gameData, sheet);
  return path ? `Declared path: ${path.name}, taken up at level 10.` : '';
}

/** The hero's name with the latest earned title, as it appears on every turn report. */
function styled(p: Profile | undefined): string {
  if (!p) return DEFAULT_NAME;
  const title = shownTitle(p);
  return title ? `${p.sheet.name} ${title}` : p.sheet.name;
}

/** The title the player chose to show, or the latest one earned. */
function shownTitle(p: Profile): string | undefined {
  return p.title && p.titles.includes(p.title) ? p.title : p.titles[p.titles.length - 1];
}

/** The sheet the Chronicler is speaking to: the active commander, or the ready Wizard in the tutorial. */
function listenerSheet(): Sheet {
  if (app.duel) return app.duel.players[app.duel.turn].sheet;
  return app.practice || !activeProfile() ? quickStartSheet(heroName()) : activeProfile()!.sheet;
}

/** Words the Chronicler may drop into a line: name, race, class and title. */
function chroniclerVars(): Record<string, string> {
  const p = activeProfile();
  const sheet = listenerSheet();
  return {
    name: heroName(),
    race: raceOf(gameData, sheet.raceId)?.name ?? '',
    class: classOf(gameData, sheet).name,
    title: (p && !app.practice ? shownTitle(p) : undefined) ?? 'Commander',
    from: personal.from,
  };
}

/** A line for a story beat, in the variant that fits this commander. */
function say(beat: string, n = 0): string {
  const sheet = listenerSheet();
  const styles = activeProfile()?.styles ?? {};
  const top = Object.entries(styles).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]?.[0];
  return fill(beatLine(chronicler, beat, { classId: sheet.classId, raceId: sheet.raceId, ...(top ? { style: top } : {}) }, n), chroniclerVars());
}

/** A note from the Chronicler, with his picture beside it where painted art is on. */
function chronNote(body: string, pose: ChroniclerPose = 'head-wry', cls = ''): string {
  return `<div class="chronicler ${cls}" role="note">${chroniclerImg(pose)}<div class="who">The Chronicler</div>${body}</div>`;
}

/** The Chronicler's name over his words on a dispatch. Wry for most lines, stern for a costly win or a defeat. */
function speaker(pose: ChroniclerPose = 'head-wry', words = 'The Chronicler:'): string {
  return `<p class="speaker">${chroniclerImg(pose)}${esc(words)}</p>`;
}

function seenBeat(id: string): boolean {
  return !!activeProfile()?.seen?.includes(id);
}

function markSeen(id: string): void {
  const p = activeProfile();
  if (p && !p.seen?.includes(id)) writeProfile(slots().active, { ...p, seen: [...(p.seen ?? []), id] });
}

const app: App = {
  screen: 'title',
  difficulty: 'easy',
  orders: new Map(),
  history: [],
  abilityChoice: new Map(),
  aiming: false,
  hintTurnDismissed: 0,
  opts: {},
  party: [],
  partyOpen: false,
  practice: false,
  asides: [],
  hallFilter: 'all',
  spies: [],
  spying: false,
  settings: { reducedMotion: false, sound: false, showThreat: true, hints: true, shareVisits: true, ...load<Partial<Settings>>(STORE.settings, {}) },
};

let root: HTMLElement;

export function startApp(el: HTMLElement): void {
  root = el;
  // The private page that reads the visit log. It runs alone: no save is read and no line is sent.
  if (new URLSearchParams(location.search).has('visits')) {
    startVisitsPage();
    return;
  }
  app.screen = load<boolean>(STORE.seenDedication, false) ? 'title' : 'dedication';
  setSound(app.settings.sound);
  // A sealed turn that arrives through a live room is opened as a pasted code is, with every check.
  initOnline({
    render,
    open: (code) => {
      openPost(code, true);
      render();
    },
    joined: () => {
      if (app.band) onlineSend(bandCode());
    },
  });
  root.addEventListener('click', onClick);
  installPictureFallback(root);
  const opener = activeProfile()?.sheet;
  sendVisit(app.settings.shareVisits, 'open', { name: opener?.name, level: opener ? levelOf(opener) : undefined }, 'open');
  // Painted art never holds up the first paint. Once the shell is up, the pictures this save needs are fetched for offline play.
  const warm = (): void => warmCast(activeProfile()?.sheet, roster.filter((c) => c.personal || app.party.includes(c.templateId)).map((c) => ({ c, name: baseContent.templates[c.templateId]?.name ?? c.id, calling: callingsOf()?.[c.templateId] })));
  if (typeof requestIdleCallback === 'function') requestIdleCallback(warm, { timeout: 4000 });
  else setTimeout(warm, 2500);
  openLink();
  window.addEventListener('hashchange', () => {
    if (openLink()) render();
  });
  // End-to-end test hook: lets the Playwright test ask the bot which taps to make. Inert without ?e2e.
  if (new URLSearchParams(location.search).has('e2e')) {
    (window as unknown as { __mg: unknown }).__mg = {
      botOrders: (): Order[] => (app.game && app.game.outcome === 'ongoing' ? planOrders(content, app.game, 'player', 'normal', 1) : []),
      // Seal the bot's orders for the seat on screen, as if tapped in. For long play by post tests.
      sealWithBot: (): void => {
        if (!app.game || app.game.outcome !== 'ongoing') return;
        app.orders = new Map(planOrders(content, app.game, 'player', 'normal', 1).map((o) => [o.unitId, o]));
        handleAction('seal', {});
        render();
      },
      // A commander of a given calling and level, and a skirmish on a known field.
      become: (classId: string, level: number, specId?: string): void => {
        const p = activeProfile();
        if (p) writeProfile(slots().active, { ...p, sheet: { ...readyHero(gameData, classId, level, p.sheet.name, specId), banner: p.sheet.banner } });
        render();
      },
      skirmish: (seed: number): void => {
        const p = activeProfile();
        if (p && !loadBattle()) startMission(skirmishId(seed, levelOf(p.sheet)), app.difficulty);
        render();
      },
      // Missions already won, so the companions they bring have joined.
      won: (ids: string[]): void => {
        const p = activeProfile();
        if (p) writeProfile(slots().active, { ...p, wins: { ...p.wins, ...Object.fromEntries(ids.filter((id) => missions.some((m) => m.id === id)).map((id) => [id, { best: 1, difficulty: 'easy' as const, turns: 10 }])) } });
        render();
      },
      grantXp: (n: number): void => {
        const p = activeProfile();
        if (p) writeProfile(slots().active, { ...p, sheet: { ...p.sheet, xp: Math.max(0, Math.min((LEVEL_CAP - 1) * XP_PER_LEVEL, p.sheet.xp + n)) } });
        render();
      },
    };
  }
  root.addEventListener('input', (e) => {
    const el = e.target;
    if (el instanceof HTMLInputElement && el.id.startsWith('band-name-') && app.bandSetup) {
      const clean = bandName(el.value);
      if (clean !== el.value) el.value = clean;
      app.bandSetup.names[Number(el.id.slice('band-name-'.length))] = clean;
      // A companion who shares a name with a player cannot be picked. The list follows the names as they are typed, without a redraw that would take the cursor.
      const atTable = new Set(app.bandSetup.names.slice(0, app.bandSetup.n).map((x) => x.trim().toLowerCase()));
      const held = app.bandSetup.mate;
      for (const b of root.querySelectorAll<HTMLButtonElement>('button[data-action="band-mate"]')) {
        const clash = atTable.has((baseContent.templates[b.dataset.id ?? '']?.name ?? '').toLowerCase());
        b.disabled = clash;
        if (clash && held === b.dataset.id) {
          app.bandSetup.mate = undefined;
          b.setAttribute('aria-pressed', 'false');
          const go = root.querySelector<HTMLButtonElement>('button[data-action="band-go"]');
          if (go) go.disabled = true;
        }
      }
      return;
    }
    if (el instanceof HTMLInputElement && el.id === 'pick-name' && app.pick) {
      const clean = cleanName(el.value);
      if (clean !== el.value) el.value = clean;
      app.pick.name = clean;
      const go = root.querySelector<HTMLButtonElement>('button[data-action="pick-go"]');
      const f = figureOf(app.pick.look);
      if (go) go.disabled = !clean.trim() || !f || (specsOf(gameData, f.classId).length > 0 && !app.pick.specId);
      return;
    }
    if (el instanceof HTMLInputElement && el.classList.contains('muster-name') && app.muster && !musterLocked()) {
      const clean = cleanName(el.value);
      if (clean !== el.value) el.value = clean;
      const who = el.dataset.who ?? '';
      if (roster.some((c) => c.chooses && c.templateId === who)) {
        musterEdit(who).name = clean;
        commitMuster(who);
      }
      return;
    }
    if (el instanceof HTMLInputElement && el.id === 'cr-name' && app.draft) {
      const clean = cleanName(el.value);
      if (clean !== el.value) el.value = clean;
      app.draft.sheet.name = clean;
      const next = root.querySelector<HTMLButtonElement>('button[data-action="cr-next"]');
      if (next) next.disabled = !clean.trim();
    }
  });
  root.addEventListener('focusin', (e) => {
    if (e.target instanceof HTMLTextAreaElement && e.target.readOnly) e.target.select();
  });
  root.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof Element && e.target.closest('[data-hex],[data-unit]')) {
      e.preventDefault();
      onClick(e);
    }
  });
  // Left and right turn the figure on the creator board, where more than one side of it is painted.
  // The page listens, and not the game's own element: a redraw drops the focus, and the keys must still turn the figure.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
    if (turnFigure(e.key === 'ArrowRight' ? 1 : -1)) e.preventDefault();
  });
  // The first-person clash from the keyboard: a number chooses a slot and the same number again uses it,
  // 0 holds ground, Enter uses the chosen slot, T turns to the next enemy within reach and F to the next friend. A held key does nothing.
  document.addEventListener('keydown', (e) => {
    if (!app.clash || app.screen !== 'battle' || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    const at = e.target instanceof Element ? e.target : null;
    if (at?.closest('input, textarea, select')) return;
    const press = (sel: string): void => {
      const el = root.querySelector<HTMLButtonElement>(sel);
      if (!el || el.disabled) return;
      e.preventDefault();
      el.click();
    };
    if (/^[0-9]$/.test(e.key)) press(`.clash-slot[data-key="${e.key}"]`);
    else if (e.key === 'Enter' && !at?.closest('button, a, summary')) press('.clash-use');
    else if ((e.key === 'f' || e.key === 'F') && root.querySelector('.clash-friend')) {
      e.preventDefault();
      handleAction('clash-friend-cycle', { id: e.shiftKey ? '-1' : '1' });
      play('tap');
      render();
    } else if ((e.key === 't' || e.key === 'T') && root.querySelector('.clash-target')) {
      e.preventDefault();
      handleAction('clash-cycle', { id: e.shiftKey ? '-1' : '1' });
      play('tap');
      render();
    }
  });
  // A drag across the stage turns the figure the way the finger went.
  let dragFrom: number | undefined;
  root.addEventListener('pointerdown', (e) => {
    dragFrom = e.target instanceof Element && e.target.closest('.mg-board-stage[data-turns]') && !e.target.closest('button') ? e.clientX : undefined;
  });
  root.addEventListener('pointerup', (e) => {
    const from = dragFrom;
    dragFrom = undefined;
    if (from !== undefined && Math.abs(e.clientX - from) >= 36) turnFigure(e.clientX < from ? 1 : -1);
  });
  root.addEventListener('pointercancel', () => {
    dragFrom = undefined;
  });
  render();
}

/* ---------- persistence ---------- */

function saveBattle(): void {
  const profile = activeProfile();
  if (!app.game || !app.mission || !profile || app.practice || app.dispatch) return;
  const save: BattleSave = {
    v: 1,
    missionId: app.mission.id,
    seed: app.game.seed,
    difficulty: app.game.difficulty,
    rulesVersion: RULES_VERSION,
    log: app.game.log,
    pending: [...app.orders.values()],
    party: app.party,
    ...(app.spies.length ? { spies: app.spies } : {}),
    ...(app.choice ? { choice: app.choice } : {}),
    ...(app.gambit ? { gambit: app.gambit } : {}),
  };
  writeProfile(slots().active, { ...profile, battle: save, updated: Date.now() });
}

function clearBattle(): void {
  const profile = activeProfile();
  if (!profile?.battle) return;
  const next = { ...profile };
  delete next.battle;
  writeProfile(slots().active, next);
}

/** The active commander's battle in progress, if it still fits this build's rules and missions. */
function loadBattle(): BattleSave | undefined {
  const save = activeProfile()?.battle;
  if (!save || save.rulesVersion !== RULES_VERSION) return undefined;
  if (!findMission(save.missionId)) return undefined;
  // A battle inside a dungeon stands only while its delve does.
  if (isDungeon(save.missionId) && !delveOf(save.missionId)) return undefined;
  return save;
}

function resumeBattle(): void {
  const save = loadBattle();
  const profile = activeProfile();
  if (!save || !profile) return;
  const mission = findMission(save.missionId);
  if (!mission) return;
  const party = save.party && validParty(baseContent, mission, save.party) ? save.party : defaultParty(mission);
  const built = buildBattle(fieldBase(), gameData, mission, profile.sheet, party);
  const run = delveOf(mission.id);
  const opts = run ? carryInto(run, built.opts) : shapeBattle(mission, built.opts, save.choice, gambitById(save.gambit));
  let game: GameState;
  try {
    game = replay(mission, built.content, save.difficulty, save.seed, save.log, opts);
  } catch {
    clearBattle();
    return;
  }
  if (game.outcome !== 'ongoing') {
    clearBattle();
    return;
  }
  content = built.content;
  app.opts = opts;
  app.mission = mission;
  app.game = game;
  app.party = [...party];
  app.choice = save.choice;
  app.gambit = save.gambit;
  app.practice = false;
  app.asides = [];
  app.spies = (save.spies ?? []).slice(0, mission.spyTokens ?? 0);
  app.spying = false;
  app.difficulty = save.difficulty;
  app.orders = new Map((save.pending ?? []).map((o) => [o.unitId, o]));
  app.history = [];
  app.report = undefined;
  app.screen = 'battle';
}

/* ---------- flow ---------- */

/** The company chooses before anyone marches. True when the muster has taken the screen. It goes on to `then` once all have chosen. */
/** The party a mission opens with: the suggestion, mended for the roles the company chose. */
function offeredParty(mission: MissionData, sheet: Sheet): string[] {
  return soundParty(fieldBase(), gameData, mission, sheet, marchRoster().map((c) => c.templateId));
}

/** A new commander meets the company before the first battle. Everyone stands ready, and anyone can be changed. */
function showCompany(then: () => void): void {
  app.muster = { draft: {} };
  app.afterMuster = then;
  app.screen = 'muster';
}

function startMission(id: string, difficulty: Difficulty): void {
  const profile = activeProfile();
  if (!profile) return;
  const mission = findMission(id);
  if (!mission) return;
  app.practice = false;
  app.duel = undefined;
  app.dispatch = undefined;
  app.party = profile.party && validParty(baseContent, mission, profile.party) && profile.party.every((t) => marchRoster().some((c) => c.templateId === t)) ? [...profile.party] : offeredParty(mission, profile.sheet);
  app.mission = mission;
  app.difficulty = difficulty;
  app.choice = undefined;
  app.gambit = undefined;
  buildGame(profile.sheet, (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 1);
  resetBattleView();
  app.screen = 'briefing';
}

const gambitById = (id: string | undefined): Gambit | undefined => chronicler.gambits.find((g) => g.id === id);

/** How far each unit sees in this state, with night and mist counted. */
const sight = (g: GameState) => (u: Unit): number => sightOf(g, template(content, u).vision);

/** The one wager the Chronicler offers on this mission. It moves on after each win here. */
function wagerFor(m: MissionData): Gambit | undefined {
  const p = activeProfile();
  if (app.practice || app.dispatch || !p || isDungeon(m.id)) return undefined;
  return offeredGambit(m, chronicler.gambits, Object.keys(p.wins).length + (p.wins[m.id] ? 1 : 0));
}

/** The delve a dungeon room belongs to, when it is the room the commander's run has reached. */
function delveOf(missionId: string | undefined): Run | undefined {
  const run = activeProfile()?.dungeon;
  const r = missionId ? parseRoomId(missionId) : undefined;
  return r && run && run.id === r.dungeonId && run.seed === r.seed && run.level === r.level && run.room === r.room ? run : undefined;
}

/** Start a delve: a run is written to the commander and the first room opens. */
function startDungeon(dungeonId: string): void {
  const p = activeProfile();
  const def = dungeons.find((d) => d.id === dungeonId);
  if (!p || !def || p.dungeon || loadBattle() || levelOf(p.sheet) < def.from) return;
  const run = startRun(def.id, (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 1, levelOf(p.sheet), app.difficulty);
  writeProfile(slots().active, { ...p, dungeon: run, updated: Date.now() });
  enterRoom();
}

/** Open the room the delve has reached. The party is fixed once the first room is won. */
function enterRoom(): void {
  const p = activeProfile();
  const run = p?.dungeon;
  const mission = run ? findMission(runRoomId(run)) : undefined;
  if (!p || !run || !mission || loadBattle()) return;
  app.practice = false;
  app.duel = undefined;
  app.dispatch = undefined;
  app.delve = undefined;
  app.mission = mission;
  app.difficulty = run.difficulty;
  app.party = run.party && validParty(baseContent, mission, run.party) ? [...run.party] : offeredParty(mission, p.sheet);
  app.choice = undefined;
  app.gambit = undefined;
  buildGame(p.sheet, (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 1);
  resetBattleView();
  app.screen = 'briefing';
}

/** Give up a delve. The run and any battle saved inside it are dropped. */
function abandonDungeon(): void {
  const p = activeProfile();
  if (!p?.dungeon) return;
  const next = { ...p, updated: Date.now() };
  delete next.dungeon;
  if (next.battle && isDungeon(next.battle.missionId)) delete next.battle;
  writeProfile(slots().active, next);
}

/** Build the battle in hand from the mission, the sheet and the chosen party. */
function buildGame(sheet: Sheet, seed: number): void {
  const mission = app.mission;
  if (!mission) return;
  const party = validParty(baseContent, mission, app.party) ? app.party : app.practice ? suggestedParty(baseContent, gameData, mission, sheet) : offeredParty(mission, sheet);
  // The drill yard hands out parts, so the tutorial fields the ready-made units. Every other battle fields the company as it chose.
  const built = buildBattle(app.practice ? baseContent : fieldBase(), gameData, mission, sheet, party, app.dispatch ? levelOf(sheet) : undefined);
  content = built.content;
  // A dungeon room after the first takes the party as the last room left it.
  const run = delveOf(mission.id);
  app.opts = app.practice ? built.opts : run ? carryInto(run, built.opts) : shapeBattle(mission, built.opts, app.choice, gambitById(app.gambit));
  app.game = createGame(mission, content, app.difficulty, seed, app.opts);
}

/** The tutorial: a practice battle with the ready Wizard. It runs with or without a commander. */
function startTutorial(): void {
  app.practice = true;
  app.duel = undefined;
  app.dispatch = undefined;
  app.mission = tutorialMission;
  app.difficulty = 'easy';
  app.party = defaultParty(tutorialMission);
  app.choice = undefined;
  app.gambit = undefined;
  buildGame(quickStartSheet(heroName()), 20261210);
  resetBattleView();
  app.screen = 'briefing';
}

function resetBattleView(): void {
  app.partyOpen = false;
  app.asides = [];
  app.spies = [];
  app.spying = false;
  app.orders = new Map();
  app.history = [];
  app.abilityChoice = new Map();
  app.selectedId = undefined;
  app.inspectId = undefined;
  app.report = undefined;
  app.score = undefined;
  app.xp = undefined;
  app.loot = undefined;
  app.rare = undefined;
  app.joined = undefined;
  app.bred = undefined;
  app.simulated = false;
  app.simReports = undefined;
  app.hintTurnDismissed = 0;
}

/** Build the ready Wizard in the first free slot and go straight to the first briefing. */
function quickStart(slot = firstEmptySlot(), band = false): void {
  if (slot < 0 || slot >= SLOT_COUNT) {
    app.notice = 'All three save slots are in use. Delete one to start a new commander.';
    app.screen = 'slots';
    return;
  }
  // The screen opens on the starter: the ready commander's class and people, on the first path. One tap begins.
  const ready = quickStartSheet(DEFAULT_NAME);
  const f = figureList().find((x) => x.classId === ready.classId) ?? figureList()[0];
  app.pick = { slot, name: DEFAULT_NAME, look: f?.look, raceId: ready.raceId, specId: f ? specsOf(gameData, f.classId)[0]?.id : undefined, step: 'who', ...(band ? { band: true } : {}) };
  app.screen = 'pick';
}

/** The figure is picked: write the commander, let the company choose, then open the first briefing. */
function finishPick(): void {
  const d = app.pick;
  const f = figureOf(d?.look);
  const name = cleanName(d?.name ?? '').trim();
  if (!d || !f || !name) return;
  const specs = specsOf(gameData, f.classId);
  if (specs.length && !specs.some((x) => x.id === d.specId)) return;
  const raceId = d.raceId && gameData.races.some((r) => r.id === d.raceId) ? d.raceId : f.raceId;
  const sheet = callingSheet(gameData, name, { raceId, classId: f.classId, ...(raceId === f.raceId ? { look: f.look } : {}), ...(d.gender ? { gender: d.gender } : {}), ...(d.specId ? { specId: d.specId } : {}) });
  if (!sheet) return;
  writeProfile(d.slot, newProfile(sheet, Date.now()));
  app.pick = undefined;
  if (d.band && app.bandSetup) {
    // Built from the seat picker: the new commander takes the seat.
    app.bandSetup.hero = `${SLOT}${d.slot}`;
    app.bandSetup.saved = true;
    app.screen = 'band-setup';
    return;
  }
  showCompany(() => startMission(missions[0]?.id ?? 'm1-laying-plans', app.difficulty));
}

/** Turn the figure on the creator board one side round. False when the stage on screen has one side only. */
function turnFigure(step: 1 | -1): boolean {
  const arrow = root.querySelector<HTMLElement>(`.mg-board-stage[data-turns] .mg-turn[data-id="${step}"]`);
  if (!arrow) return false;
  handleAction(arrow.dataset.action ?? '', arrow.dataset);
  render();
  return true;
}

/** "No Dwarf is a Warlock." and the reason the people's table gives. */
const shutWords = (raceId: string | undefined, classId: string | undefined): string | undefined => {
  const race = gameData.races.find((r) => r.id === raceId);
  const cls = gameData.classes.find((c) => c.id === classId);
  const why = closedWhy(race, classId);
  return race && cls && why ? `No ${race.name} is a ${cls.name}. ${why}` : undefined;
};

/** The figure on the pick screen's stage, as the screen draws it. */
function pickPicture(): Portrait | undefined {
  const d = app.pick;
  const f = figureOf(d?.look);
  if (!d || !f) return undefined;
  const raceId = d.raceId ?? f.raceId;
  return heroPicture({ name: d.name, raceId, classId: f.classId, specId: d.step === 'path' ? d.specId : undefined, xp: 0, look: raceId === f.raceId ? f.look : undefined, gender: d.gender ?? shownGender({ raceId, classId: f.classId, look: raceId === f.raceId ? f.look : undefined }) }, d.tier ?? 't1');
}

function openCreator(slot = firstEmptySlot()): void {
  if (slot < 0 || slot >= SLOT_COUNT) {
    app.notice = 'All three save slots are in use. Delete one to start a new commander.';
    app.screen = 'slots';
    return;
  }
  app.draft = newDraft(slot, DEFAULT_NAME);
  app.screen = 'creator';
}

function finishCreator(): void {
  const d = app.draft;
  if (!d) return;
  if (d.refit) {
    const profile = slots().slots[d.slot];
    if (profile) {
      const next: Profile = { ...profile, sheet: d.sheet, updated: Date.now() };
      delete next.battle;
      writeProfile(d.slot, next);
    }
    app.screen = 'sheet';
  } else {
    writeProfile(d.slot, newProfile(d.sheet, Date.now()));
    if (app.bandSetup) {
      // Built from the seat picker: the new commander takes the seat.
      app.bandSetup.hero = `${SLOT}${d.slot}`;
      app.bandSetup.saved = true;
      app.draft = undefined;
      app.screen = 'band-setup';
      return;
    }
    showCompany(() => {
      app.screen = 'title';
    });
  }
  app.draft = undefined;
}

function pushHistory(): void {
  app.history.push([...app.orders.values()].map((o) => ({ ...o, path: [...o.path] })));
  if (app.history.length > 50) app.history.shift();
}

/** The companions who have lines of their own, by unit. */
const VOICES: Record<string, Voice | undefined> = Object.fromEntries(roster.filter((c) => c.voice).map((c) => [c.templateId, c.voice]));
const voiced: { seed: number; said: Set<string> } = { seed: -1, said: new Set() };

/** Write the report of one resolved turn, as seen from the player's seat of the states given. */
function makeReport(before: GameState, after: GameState, events: Parameters<typeof reportLines>[3]): Report {
  const vis = visibleHexes(after, 'player', sight(after));
  const visBefore = visibleHexes(before, 'player', sight(before));
  const seen = (id: string): boolean => {
    const u = getUnit(after, id) ?? getUnit(before, id);
    if (!u) return false;
    if (u.side === 'player') return true;
    const b = getUnit(before, id);
    return vis.has(key(u.pos)) || (b ? visBefore.has(key(b.pos)) : false);
  };
  const openers = chronicler.reportOpen;
  const lines = reportLines(content, before, after, events, seen, chronicler.twists);
  // A companion with a voice says each of their lines once a battle.
  if (voiced.seed !== after.seed || before.turn === 1) {
    voiced.seed = after.seed;
    voiced.said = new Set();
  }
  if (!app.practice) for (const v of spokenLines(VOICES, before, after, events, voiced.said)) lines.push(`<span class="voice">${esc(v.name)}: "${esc(v.line)}"</span>`);
  return { turn: before.turn, lines, opener: openers[before.turn % openers.length] ?? '', cues: cuesFor(events) };
}

/** Resolve one turn with the given orders for the player's side and write its report. */
/** The events of the turn resolved last, for the first-person clash to read. */
let lastEvents: readonly GameEvent[] = [];
let lastCues: Cue[] = [];

function resolveWith(playerOrders: Order[]): Report | undefined {
  const game = app.game;
  if (!game || game.outcome !== 'ongoing') return undefined;
  const before = game;
  const result = resolveTurn(content, before, playerOrders, planOrders(content, game, 'enemy', game.difficulty));
  app.game = result.state;
  lastEvents = result.events;
  lastCues = cuesFor(result.events);
  const report = makeReport(before, result.state, result.events);
  const aside = asideFor(before, result.state);
  if (aside) report.aside = aside;
  return report;
}

/* ---------- play by post and the Weekly Dispatch ---------- */

const postDeps: PostDeps = { base: baseContent, data: gameData, missions, gambits: chronicler.gambits, find: findMission };
const thisWeek = (): Dispatch | undefined => dispatchFor(missions, weekId(new Date()));
const allScores = (): ScoreEntry[] => parseScores(load<unknown>(STORE.scores, []));
const linkFor = (code: string): string => `${location.origin}${location.pathname}#${LINK_KEY}=${code}`;

/** Take the field for this week's dispatch: a fixed seed, normal difficulty, the enemy at the commander's level. */
function startDispatch(): void {
  const profile = activeProfile();
  const d = thisWeek();
  if (!profile || !d || loadBattle()) return;
  app.practice = false;
  app.duel = undefined;
  app.dispatch = d.week;
  app.mission = d.mission;
  app.difficulty = d.difficulty;
  app.party = profile.party && validParty(baseContent, d.mission, profile.party) && profile.party.every((t) => marchRoster().some((c) => c.templateId === t)) ? [...profile.party] : offeredParty(d.mission, profile.sheet);
  app.choice = undefined;
  app.gambit = undefined;
  buildGame(profile.sheet, d.seed);
  resetBattleView();
  app.screen = 'briefing';
}

/** Put a score on this device's board unless the same battle is there already. */
function addScore(entry: ScoreEntry): boolean {
  const scores = allScores();
  if (scores.some((s) => sameScore(s, entry))) return false;
  store(STORE.scores, [...scores, entry].slice(-MAX_SCORES));
  return true;
}

/** Offer a score for sending: a link, and a code for when the link is too long. */
function shareScore(entry: ScoreEntry | undefined): void {
  const code = entry ? encodeScore(entry) : undefined;
  if (!entry || !code) return;
  const mission = findMission(entry.missionId);
  app.post = {
    out: {
      title: `${entry.name}'s score: ${entry.total}`,
      about: `${mission?.title ?? 'A battle'}${entry.week ? `, the Weekly Dispatch for ${weekWords(entry.week)}` : ''}. Whoever opens this has the battle fought again on their device. If the score holds, it goes on their board.`,
      code,
    },
  };
  app.screen = 'post';
}

/** "Chapter I: Laying Plans" for a campaign mission. A skirmish belongs to no chapter. */
const chapterLine = (m: MissionData): string =>
  isDungeon(m.id) ? `${m.chapterTitle}, room ${(parseRoomId(m.id)?.room ?? 0) + 1} of ${ROOM_COUNT}` : isSkirmish(m.id) ? `${m.chapter}: ${m.chapterTitle}` : `Chapter ${m.chapter}: ${m.chapterTitle}`;

/** A new skirmish at the commander's level, on ground made from a fresh seed. */
function startSkirmish(): void {
  const p = activeProfile();
  if (!p || loadBattle()) return;
  startMission(skirmishId((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 1, levelOf(p.sheet)), app.difficulty);
}

const weekWords = (week: string): string => `week ${Number(week.slice(6))} of ${week.slice(0, 4)}`;

/** Open a play by post code or link. Everything in it is checked before it is used. */
function openPost(text: string, fromRoom = false): void {
  const u = unpack(text);
  if (!u.ok) {
    app.post = { ...(app.post ?? {}), msg: u.error, ok: false };
    return;
  }
  const kind = kindOf(u.payload);
  if (kind === 'score') {
    const check = confirmScore(postDeps, u.payload);
    if (!check.ok) {
      app.post = { msg: check.error, ok: false };
      return;
    }
    const e = check.entry;
    const fresh = addScore(e);
    const where = findMission(e.missionId)?.title ?? 'the field';
    app.post = { msg: `Confirmed. The battle was fought again here and ${e.name} scored ${e.total} on ${where}${e.week ? `, the dispatch for ${weekWords(e.week)}` : ''}. ${fresh ? 'The score is on the board.' : 'The board already held it.'}`, ok: true };
    return;
  }
  if (kind === 'warband') {
    const read = readWarband(postDeps, u.payload);
    if (!read.ok) {
      if (!fromRoom) app.post = { msg: read.error, ok: false };
      return;
    }
    bandReceive(read.game, fromRoom);
    return;
  }
  if (kind === 'duel' || kind === 'coop') {
    const read = readPostGame(postDeps, u.payload);
    if (!read.ok) {
      app.post = { msg: read.error, ok: false };
      return;
    }
    const mine = load<string>(STORE.post, '');
    const flat = text.replace(/\s+/g, '');
    if (mine && flat.slice(flat.indexOf(POST_PREFIX)) === mine) {
      app.post = { msg: 'That is the code you sent. Wait for the other player to send one back, then open theirs.', ok: false };
      return;
    }
    // A challenge with one party in it: this player picks a party and joins.
    if (read.game.pl.length < 2) openDuelSetup(kind, read.game);
    else enterPost(read.game, read.game.f === 0 ? 1 : 0);
    return;
  }
  app.post = { msg: 'This game cannot open that kind of code.', ok: false };
}

/** A link opened with a code after the hash: take the code, then clear it from the address bar. */
function openLink(): boolean {
  const hash = location.hash;
  if (!hash.includes(POST_PREFIX)) return false;
  history.replaceState(null, '', location.pathname + location.search);
  app.screen = 'post';
  openPost(decodeURIComponent(hash));
  return true;
}

/* ---------- pass and play ---------- */

const READY = 'ready:';
const SLOT = 'slot:';
const CAST = 'cast:';

function openDuelSetup(mode: 'local' | 'duel' | 'coop' = 'local', join?: PostGame): void {
  // The page is open from here on, so the family can be picked on a device with no save.
  app.screen = 'duel-setup';
  const active = activeProfile() ? `${SLOT}${slots().active}` : `${READY}wizard`;
  // A device with no save that has sat as one of the family before opens on them again.
  const last = lastSeat(gameData);
  const mine = activeProfile() ? active : last ? `${CAST}${last}` : `${READY}warrior`;
  // The usual parties, less anyone who has yet to choose. Free places go to whoever stands next on the roster.
  const can = fieldRoster().map((c) => c.templateId);
  const fill = (want: string[], size: number, taken: string[]): string[] => [...want.filter((t) => can.includes(t)), ...can.filter((t) => !want.includes(t) && !taken.includes(t))].slice(0, size);
  const firstParty = mode === 'coop' ? fill(['kenny'], 1, ['becks']) : fill(['justine', 'ethan', 'kenny'], 3, ['becks', 'izzee', 'maren']);
  const parties: [string[], string[]] = [firstParty, mode === 'coop' ? fill(['becks'], 1, firstParty) : fill(['becks', 'izzee', 'maren'], 3, firstParty)];
  if (!app.duelSetup || app.duelSetup.mode !== mode || mode !== 'local') {
    app.duelSetup = { level: 10, heroes: [active, mode === 'local' ? `${READY}warrior` : mine], parties, mode, ...(join ? { join } : {}), ...(mode === 'coop' ? { missionId: join?.m ?? missions[0]!.id } : {}) };
  }
  // One of each in co-op: a player who answers does not bring the partner's commander or companion.
  const theirs = mode === 'coop' && join?.pl[0] ? [...(join.pl[0].c ? [join.pl[0].c.id] : []), ...join.pl[0].p] : [];
  if (theirs.length && app.duelSetup.join === join) {
    app.duelSetup.parties[1] = fill(app.duelSetup.parties[1].filter((t) => !theirs.includes(t)), 1, theirs);
    if (theirs.includes(app.duelSetup.heroes[1].slice(CAST.length))) app.duelSetup.heroes[1] = activeProfile() ? active : `${READY}warrior`;
  }
  // A commander does not also march in their own party: another of the company takes the place.
  for (const i of [0, 1] as const) {
    const id = app.duelSetup.heroes[i].startsWith(CAST) ? app.duelSetup.heroes[i].slice(CAST.length) : '';
    if (id && app.duelSetup.parties[i].includes(id)) app.duelSetup.parties[i] = fill(app.duelSetup.parties[i].filter((t) => t !== id), mode === 'coop' ? 1 : 3, [id, ...app.duelSetup.parties[i === 0 ? 1 : 0]]);
  }
  app.duel = undefined;
  app.screen = 'duel-setup';
}

const setupSize = (): number => (app.duelSetup?.mode === 'coop' ? COOP_PARTY_SIZE : DUEL_PARTY_SIZE);
/** The seat this device fills in a setup by post: the challenger sits first. */
const setupSeat = (): 0 | 1 => (app.duelSetup?.join ? 1 : 0);

/** The commander a setup choice names: a saved one, or a ready one of a class at the chosen level. */
function duellist(i: 0 | 1): Duellist | undefined {
  const setup = app.duelSetup;
  if (!setup) return undefined;
  const id = setup.heroes[i];
  const party = setup.parties[i].filter((t) => fieldRoster().some((c) => c.templateId === t)).slice(0, setupSize());
  // The companions fight as the save on this device chose them. The callings go with the party, so another device builds the same units.
  const callings = callingsFor(callingsOf(), party);
  if (id.startsWith(SLOT)) {
    const p = slots().slots[Number(id.slice(SLOT.length))];
    return p ? { name: p.sheet.name, sheet: p.sheet, party, callings } : undefined;
  }
  const name = i === 0 ? 'Player One' : 'Player Two';
  // In co-op a ready commander arrives at the mission's own level.
  const level = setup.mode === 'coop' ? (missions.find((m) => m.id === setup.missionId)?.level ?? setup.level) : setup.level;
  if (id.startsWith(CAST)) {
    // One of the family commands as themselves, under the calling this device holds for them.
    const c = castSeats().find((x) => x.id === id.slice(CAST.length));
    const sheet = c?.calling ? callingSheet(gameData, c.name, c.calling, level, !!c.fixed) : undefined;
    if (!c?.calling || !sheet) return undefined;
    const cast = c.companion ? { id: c.companion, k: c.calling } : undefined;
    return { name: c.name, sheet, party: party.filter((t) => t !== c.companion), callings: callingsFor(callingsOf(), party.filter((t) => t !== c.companion)), ...(cast ? { cast, hero: castCommander(gameData, baseContent, cast.id, sheet) } : {}) };
  }
  const cls = gameData.classes.find((c) => c.available && c.id === id.slice(READY.length));
  return cls ? { name, sheet: readyHero(gameData, cls.id, level, name), party, callings } : undefined;
}

function startDuel(): void {
  const one = duellist(0);
  const two = duellist(1);
  if (!one || !two || one.party.length !== DUEL_PARTY_SIZE || two.party.length !== DUEL_PARTY_SIZE) return;
  const built = buildDuel(applyCallings(baseContent, gameData, mergeCallings([withStarters(gameData, one.callings), withStarters(gameData, two.callings)])), gameData, duelMission, one, two);
  content = built.content;
  app.opts = built.opts;
  app.mission = duelMission;
  app.practice = true;
  app.difficulty = 'easy';
  app.choice = undefined;
  app.gambit = undefined;
  resetBattleView();
  const state = createGame(duelMission, content, 'easy', (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 1, built.opts);
  app.duel = { players: [one, two], state, turn: 0, reports: [undefined, undefined] };
  app.game = state;
  app.screen = 'handover';
}

/* ---------- duel and co-op by post ---------- */

/** The field as the player holding the device sees it. The second duellist sees it mirrored. Co-op partners share one view. */
const seatView = (d: NonNullable<App['duel']>): GameState => (d.band || d.post?.kind === 'coop' || d.turn === 0 ? d.state : flipState(d.state));

/** Whether the player holding the device commands this unit. In co-op each player commands two of the four. */
function commands(u: Unit): boolean {
  if (u.side !== 'player') return false;
  const d = app.duel;
  if (d?.band) return warbandSeat(d.band.battle, d.state, u) === app.band?.seat;
  return d?.post?.kind !== 'coop' || coopSeat(d.state, u) === d.turn;
}

/** The setup by post is done: a challenger's game goes out as a code, and one who answers takes the field. */
function startPost(): void {
  const setup = app.duelSetup;
  if (!setup || setup.mode === 'local') return;
  const seat = setupSeat();
  const me = duellist(seat);
  if (!me || me.party.length !== setupSize()) return;
  if (me.cast) rememberSeat(gameData, me.cast.id);
  if (setup.join) {
    enterPost({ ...setup.join, pl: [setup.join.pl[0]!, toSeat(me)] }, 1);
    return;
  }
  const game: PostGame = {
    k: setup.mode === 'duel' ? 'd' : 'c',
    r: RULES_VERSION,
    s: (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 1,
    ...(setup.mode === 'coop' ? { m: setup.missionId ?? missions[0]!.id, d: app.difficulty } : {}),
    pl: [toSeat(me)],
    l: [],
    f: 0,
  };
  const code = pack(game);
  store(STORE.post, code);
  const mission = missions.find((m) => m.id === game.m);
  app.post = {
    out: {
      title: setup.mode === 'duel' ? `${me.name}'s challenge to a duel` : `${me.name}'s call to share a command`,
      about:
        setup.mode === 'duel'
          ? 'Send this to your rival. They pick a party, seal the first turn and send a link back. Open that link here to answer it.'
          : `Send this to your partner. The mission is ${mission?.title ?? 'chosen'}, on ${game.d ?? 'easy'}. They pick a commander and a companion, seal the first turn and send a link back.`,
      code,
    },
  };
  app.screen = 'post';
}

/** Take a seat in a posted game: rebuild the field from the code, show the last turn's report, and plan. */
function enterPost(game: PostGame, me: 0 | 1): void {
  const battle = postBattle(postDeps, duelMission, game);
  const [a, b] = game.pl;
  if (!battle || !a || !b) {
    app.post = { msg: 'The code does not hold a valid game.', ok: false };
    app.screen = 'post';
    return;
  }
  let played: ReturnType<typeof replayPost>;
  try {
    played = replayPost(battle, game);
  } catch {
    app.post = { msg: 'The game in that code could not be rebuilt.', ok: false };
    app.screen = 'post';
    return;
  }
  content = battle.content;
  app.opts = battle.opts;
  app.mission = battle.mission;
  app.practice = true;
  app.dispatch = undefined;
  app.difficulty = battle.difficulty;
  app.choice = undefined;
  app.gambit = undefined;
  resetBattleView();
  const d: NonNullable<App['duel']> = { players: [fromSeat(a), fromSeat(b)], state: played.state, turn: me, reports: [undefined, undefined], post: { kind: battle.kind, game, battle } };
  app.duel = d;
  app.game = seatView(d);
  app.report = played.before && played.events ? postReport(d, played.before, played.state, played.events) : undefined;
  app.post = undefined;
  // A finished game with nothing to read goes straight to the result.
  app.screen = played.state.outcome !== 'ongoing' && !app.report ? 'duel-end' : 'battle';
}

/** The report of a posted turn, written for the seat this device holds. */
function postReport(d: NonNullable<App['duel']>, before: GameState, after: GameState, events: Parameters<typeof reportLines>[3]): Report {
  if (d.post?.kind === 'coop') return makeReport(before, after, events);
  return d.turn === 0 ? duelReport(before, after, events) : duelReport(flipState(before), flipState(after), events);
}

/**
 * Seal by post. If the other player's orders for this turn are waiting, the turn resolves here.
 * Otherwise these orders are sealed into a code for the other player to answer.
 */
function postSeal(): void {
  const d = app.duel;
  const post = d?.post;
  if (!d || !post || d.state.outcome !== 'ongoing') return;
  const me = d.turn;
  const orders = [...app.orders.values()].filter((o) => {
    const u = getUnit(seatView(d), o.unitId);
    return !!u && commands(u);
  });
  app.orders = new Map();
  app.history = [];
  app.selectedId = undefined;
  app.inspectId = undefined;
  const g = post.game;
  if (g.q) {
    const theirs = unpackOrders(g.q);
    const [first, second] = me === 0 ? [orders, theirs] : [theirs, orders];
    const before = d.state;
    const result = stepPost(post.battle, before, first, second);
    d.state = result.state;
    g.l.push([packOrders(first), packOrders(second)]);
    delete g.q;
    g.f = me;
    app.game = seatView(d);
    app.report = postReport(d, before, result.state, result.events);
    if (result.state.outcome !== 'ongoing') post.unsent = true;
    return;
  }
  g.q = packOrders(orders);
  g.f = me;
  sendPost();
}

/** Put the posted game into a code for the other player, and show it. */
function sendPost(): void {
  const d = app.duel;
  const post = d?.post;
  if (!d || !post) return;
  const other = d.players[d.turn === 0 ? 1 : 0].name;
  const over = d.state.outcome !== 'ongoing';
  const code = pack(post.game);
  store(STORE.post, code);
  app.post = {
    out: {
      title: over ? `The result, for ${other}` : `Sealed orders for turn ${d.state.turn}, for ${other}`,
      about: over
        ? `The battle is over. Send this to ${other} so their game shows the last turn and the result.`
        : `Your orders are sealed inside. ${other} opens this, seals their own orders and the turn resolves on their device. They then send the next link back to you.`,
      code,
    },
  };
  app.duel = undefined;
  app.practice = false;
  app.screen = 'post';
}

/* ---------- the warband: co-op for two to ten, each on their own device ---------- */

let bandCache: Record<string, BandRec> | undefined;
const bandRecs = (): Record<string, BandRec> => (bandCache ??= loadBands(postDeps));

/** Keep the game in hand on this device. */
function bandPersist(): void {
  const b = app.band;
  if (!b) return;
  b.at = Date.now();
  bandRecs()[b.game.id] = b;
  saveBands(bandRecs());
}

/** The newest code for the game in hand, as this seat would send it. */
const bandCode = (): string => (app.band ? packWarband({ ...app.band.game, f: app.band.seat }) : '');

/** Offer the game in hand on the share screens: a link to post to the group. */
function bandOut(): void {
  const b = app.band;
  if (!b) return;
  const mission = missions.find((m) => m.id === b.game.m)?.title ?? 'the field';
  const open = openSeats(b.game).length;
  app.post = {
    out: {
      title: open ? `${b.game.nm[b.seat]}'s call to the warband` : `The latest from ${b.game.nm[b.seat]}`,
      about: open
        ? `Post this in the group chat. Whoever opens it picks an open seat. ${mission} on ${b.game.d}.`
        : `Post this in the group chat. It carries the whole game, so a player who was away can catch up from this one link.`,
      code: bandCode(),
    },
    ...(app.post?.copied ? { copied: app.post.copied } : {}),
  };
}

function bandShareBox(): string {
  bandOut();
  const out = app.post?.out;
  if (!out) return '';
  return shareBox({ title: openSeats(app.band!.game).length ? 'Invite the others' : 'Share the latest', about: out.about, link: linkFor(out.code), code: out.code, ...(app.post?.copied ? { copied: app.post.copied } : {}), canShare: typeof navigator.share === 'function' });
}

const seatOf = (d: WarbandGame, i: number): Duellist | undefined => {
  const p = d.pl[i];
  return p ? { name: p.n, sheet: p.sh, party: p.p } : undefined;
};

/** The field for a game with every seat taken. A game that cannot be rebuilt is not entered. */
function bandField(g: WarbandGame): { battle: WarbandBattle; state: GameState; before?: GameState; events?: GameEvent[] } | undefined {
  if (openSeats(g).length) return undefined;
  const battle = warbandBattle(postDeps, g);
  if (!battle) return undefined;
  try {
    return { battle, ...replayWarband(battle, g) };
  } catch {
    return undefined;
  }
}

/** The screen this game belongs on now: the muster, the field, the wait for other seats, or the end. */
function bandRoute(): void {
  const b = app.band;
  app.bandStep = undefined;
  if (!b) return;
  const g = b.game;
  const field = bandField(g);
  if (!field) {
    app.duel = undefined;
    app.screen = 'band-muster';
    return;
  }
  const { battle, state } = field;
  const mine = seatOf(g, b.seat)!;
  content = battle.content;
  app.opts = battle.opts;
  app.mission = battle.mission;
  app.practice = true;
  app.dispatch = undefined;
  app.difficulty = battle.difficulty;
  app.choice = undefined;
  app.gambit = undefined;
  // Orders being planned survive a refresh of the same turn. A new turn starts clean.
  if (!app.duel?.band || app.game?.turn !== state.turn || app.duel.state.seed !== state.seed) resetBattleView();
  app.duel = { players: [mine, mine], state, turn: 0, reports: [undefined, undefined], band: { battle } };
  app.game = state;
  const fresh = g.l.length > b.seen && !!field.before && !!field.events;
  if (fresh && field.before && field.events) app.report = makeReport(field.before, state, field.events);
  bandOut();
  if (fresh) app.screen = 'battle';
  else if (state.outcome !== 'ongoing') app.screen = 'duel-end';
  else if (g.q[String(b.seat)] || !seatStanding(battle, state, b.seat)) app.screen = 'band-wait';
  else app.screen = 'battle';
}

/** Seal this seat's orders. If they were the last, the turn resolves here. Either way the game goes out. */
function bandSeal(): void {
  const b = app.band;
  const d = app.duel;
  if (!b || !d?.band || d.state.outcome !== 'ongoing') return;
  const orders = [...app.orders.values()].filter((o) => {
    const u = getUnit(d.state, o.unitId);
    return !!u && commands(u);
  });
  app.orders = new Map();
  app.history = [];
  app.selectedId = undefined;
  app.inspectId = undefined;
  const turns = b.game.l.length;
  b.game = advanceWarband(d.band.battle, sealWarband(b.game, b.seat, orders)).game;
  app.bandOwes = b.game.l.length > turns && !onlineRoomLive();
  app.bandNote = undefined;
  bandPersist();
  onlineSend(bandCode());
  bandRoute();
}

/**
 * Codes a live room sent for games this device has not joined yet. A player who opens the invite
 * afterwards would otherwise miss the seats taken before they came, so these are merged in at that point.
 */
const roomHeld = new Map<string, WarbandGame[]>();

function holdFromRoom(g: WarbandGame): void {
  const list = [...(roomHeld.get(g.id) ?? []), g].slice(-8);
  roomHeld.delete(g.id);
  roomHeld.set(g.id, list);
  for (const old of [...roomHeld.keys()].slice(0, Math.max(0, roomHeld.size - 4))) roomHeld.delete(old);
}

function withHeld(g: WarbandGame): WarbandGame {
  let out = g;
  for (const h of roomHeld.get(g.id) ?? []) {
    const m = mergeWarband(out, h);
    if (m.ok) out = m.game;
  }
  return out;
}

/** What a device is told when a game has no seat left for it. */
const BAND_FULL = 'The players in it can carry on without this device. You can start a new warband game of your own, or go back to the main menu.';

/**
 * A warband code arrives, by link, by paste or through a live room. A game this device knows is merged.
 * A game it does not know is offered as an invite, unless it came through a room, which never starts anything.
 */
function bandReceive(incoming: WarbandGame, fromRoom: boolean): void {
  const active = app.band?.game.id === incoming.id;
  const known = active ? app.band : bandRecs()[incoming.id];
  if (!known) {
    if (fromRoom) holdFromRoom(incoming);
    else openBandJoin(incoming);
    return;
  }
  const merged = mergeWarband(known.game, incoming);
  if (!merged.ok) {
    if (!fromRoom) {
      app.post = { msg: merged.error, ok: false };
      app.screen = 'post';
    }
    return;
  }
  const battle = warbandBattle(postDeps, merged.game);
  const game = battle ? advanceWarband(battle, merged.game).game : merged.game;
  if (JSON.stringify(game.pl[known.seat]) !== JSON.stringify(known.game.pl[known.seat])) {
    // Someone else took the same seat on another device, and theirs is the claim every device keeps.
    const name = game.nm[known.seat] ?? 'That';
    // Two devices can pick the same person for different seats. The one that loses is told who, by name.
    const was = known.game.pl[known.seat]?.n;
    const twin = was ? game.pl.some((p, i) => i !== known.seat && p?.n.toLowerCase() === was.toLowerCase()) : false;
    const lost = twin ? `Someone else is playing ${was} on another device, and the game keeps theirs.` : `Someone else took ${name}'s seat on another device, and the game keeps theirs.`;
    delete bandRecs()[game.id];
    saveBands(bandRecs());
    if (active) {
      app.band = undefined;
      app.duel = undefined;
    }
    if (fromRoom && !active) return;
    if (openSeats(game).length) {
      openBandJoin(game);
      if (app.bandSetup) app.bandSetup.msg = `${lost} ${twin ? 'Pick someone else.' : 'Pick a seat that is still open.'}`;
    } else {
      app.post = { msg: `${lost} That game is now full. ${BAND_FULL}`, ok: false, full: true };
      app.screen = 'post';
    }
    return;
  }
  const grew = game.l.length > known.game.l.length;
  const news = !sameWarband({ ...known.game, f: 0 }, { ...game, f: 0 });
  known.game = game;
  // This device now holds a turn the sender's link did not. The others may not have it, so this device posts too.
  if (!fromRoom && grew && game.l.length > incoming.l.length && !onlineRoomLive() && !app.bandOwes) app.bandOwes = 'link';
  if (!fromRoom) app.bandNote = news ? undefined : 'That link holds nothing new. This device is already up to date.';
  if (!active) {
    if (fromRoom) {
      bandRecs()[game.id] = known;
      saveBands(bandRecs());
      return;
    }
    app.band = known;
  }
  bandPersist();
  // Nothing is sent back. A room sends each seat's code to every other seat, and a merge is a union, so every device reaches the same game from what it hears.
  const here = app.screen;
  if (!fromRoom || here === 'band-muster' || here === 'band-wait' || (here === 'battle' && !!app.duel?.band && grew)) bandRoute();
}

/** Host: a setup screen to make a game. */
function openBandSetup(): void {
  app.bandSetup = { n: 4, names: Array.from({ length: WARBAND_MAX }, (_, i) => openSeatName(i)), missionId: missions[0]!.id, hero: '' };
  app.bandSetup.hero = bandDefaultHero();
  app.screen = 'band-setup';
}

/** A player who opens an invite: pick a seat, then a commander. */
function openBandJoin(invite: WarbandGame): void {
  const game = withHeld(invite);
  if (!openSeats(game).length) {
    app.post = { msg: `That game is full. Every seat is taken, and this device holds none of them. ${BAND_FULL}`, ok: false, full: true };
    app.screen = 'post';
    return;
  }
  app.bandSetup = { n: game.n, names: [...game.nm], missionId: game.m, hero: '', join: { game, seat: openSeats(game)[0]! } };
  app.bandSetup.hero = bandDefaultHero();
  app.screen = 'band-setup';
}

/** One of the family as a seat in shared play. */
interface CastSeat {
  id: string;
  name: string;
  role: string;
  /** What they fight as. Absent for someone the rules cannot seat as a commander. */
  calling?: Pick<Calling, 'raceId' | 'classId' | 'look' | 'gender' | 'specId' | 'traits'> | undefined;
  /** This device's own saved commander, where it carries the seat's name. */
  saved?: Sheet | undefined;
  /** The companion this seat is, for the six who choose a calling. */
  companion?: string | undefined;
  picture: (level: number) => Portrait;
  classId?: string | undefined;
  zoom?: number | undefined;
  /** The calling is the game's, not the player's: no one changes it. */
  fixed?: boolean | undefined;
  /** The name the seat is seen under on the field, where it is not its own. */
  alias?: string | undefined;
  /** The seat's starter can be kept as a saved commander: the slot that holds one already, or -1 when none does. */
  keep?: number | undefined;
}

/** The save slot that holds a seat's starter as a saved commander, or -1. */
const keptSlot = (seat: string): number => slots().slots.findIndex((p) => !!p && seatOfCommander(gameData, p.sheet) === seat);

/** The eight seats, in the order the family is listed: the commander, the six who choose, then the ready-made. */
function castSeats(): CastSeat[] {
  const p = activeProfile();
  const ready = quickStartSheet(DEFAULT_NAME);
  const f = figureList().find((x) => x.classId === ready.classId);
  const own = p && p.sheet.name.trim().toLowerCase() === DEFAULT_NAME.toLowerCase() ? p.sheet : undefined;
  const firstPath = specsOf(gameData, ready.classId)[0]?.id;
  const markCalling = { raceId: ready.raceId, classId: ready.classId, ...(f && f.raceId === ready.raceId ? { look: f.look } : {}), ...(firstPath ? { specId: firstPath } : {}) };
  const roleOf = (classId: string, specId?: string): string => {
    const cls = gameData.classes.find((c) => c.id === classId);
    return cls?.specs?.find((x) => x.id === specId)?.role ?? cls?.role ?? 'damage';
  };
  const mark: CastSeat = {
    id: 'mark',
    name: DEFAULT_NAME,
    role: own ? roleOf(own.classId, own.specId) : roleOf(markCalling.classId),
    calling: markCalling,
    saved: own,
    picture: (level) => heroPicture(own ?? { ...ready, ...markCalling, xp: (Math.max(1, level) - 1) * XP_PER_LEVEL }),
    classId: own?.classId ?? ready.classId,
  };
  const six = roster
    .filter((c) => c.chooses)
    .map((c): CastSeat => {
      const name = companionWords(c).name;
      const k = callingsOf()?.[c.templateId] ?? starterOf(gameData, c.templateId);
      // A saved commander who is this seat's starter sits here as themselves, with their own level and gear.
      const twin = p && seatOfCommander(gameData, p.sheet) === c.templateId ? p.sheet : undefined;
      const twinName = starterOf(gameData, c.templateId)?.name;
      if (twin && twinName && k) return { id: c.templateId, name: twinName, role: roleOf(twin.classId, twin.specId), calling: plainCalling(k), saved: twin, picture: () => heroPicture(twin), classId: twin.classId };
      const alias = seatAlias(gameData, c.templateId, k);
      return {
        ...(alias ? { alias, ...(alias === twinName && starterCommander(gameData, c.templateId) ? { keep: keptSlot(c.templateId) } : {}) } : {}),
        id: c.templateId,
        name,
        role: fieldBase().templates[c.templateId]?.role ?? (k ? roleOf(k.classId, k.specId) : 'damage'),
        calling: k ? { raceId: k.raceId, classId: k.classId, ...(k.look ? { look: k.look } : {}), ...((k.gender ?? castGender(c)) ? { gender: k.gender ?? castGender(c) } : {}), ...(k.specId ? { specId: k.specId } : {}), ...(k.traits ? { traits: k.traits } : {}) } : undefined,
        companion: c.templateId,
        picture: (level) => companionPicture(c, name, level, k),
        classId: k?.classId,
      };
    });
  const fixed = roster
    .filter((c) => c.personal && !c.chooses)
    .map((c): CastSeat => {
      const name = baseContent.templates[c.templateId]?.name ?? c.id;
      // A ready-made companion with a calling of their own commands under it. Nobody chooses for them.
      const k = fixedCalling(gameData, c.templateId);
      return { id: c.templateId, name, role: k ? roleOf(k.classId, k.specId) : (baseContent.templates[c.templateId]?.role ?? 'damage'), ...(k ? { calling: k, companion: c.templateId, fixed: true } : {}), picture: (level) => companionPicture(c, name, level), classId: c.classId, zoom: 1.9 };
    });
  return [mark, ...six, ...fixed];
}

/** The names a warband setup cannot use: the players seated already, and every companion in the game. */
function bandTakenNames(): Set<string> {
  const s = app.bandSetup;
  const out = new Set<string>();
  for (const seat of s?.join?.game.pl ?? []) {
    if (!seat) continue;
    out.add(seat.n.toLowerCase());
    for (const id of seat.p) out.add((baseContent.templates[id]?.name ?? id).toLowerCase());
    // A seat or a companion seen under another name holds that name too.
    for (const a of [seat.c ? seatAlias(gameData, seat.c.id, seat.c.k) : undefined, ...seat.p.map((id) => seatAlias(gameData, id, seat.y?.[id]))]) if (a) out.add(a.toLowerCase());
  }
  return out;
}

/** The name the chosen commander sits under. */
function bandMyName(): string | undefined {
  const s = app.bandSetup;
  if (!s) return undefined;
  if (s.hero.startsWith(CAST)) return castSeats().find((x) => x.id === s.hero.slice(CAST.length))?.name;
  if (s.hero.startsWith(SLOT)) {
    const name = bandName(slots().slots[Number(s.hero.slice(SLOT.length))]?.sheet.name ?? '');
    return goodBandName(name) ? name : undefined;
  }
  return undefined;
}

/** Who the picker opens on: this device's own commander where it has one, else the commander's seat. */
function bandDefaultHero(): string {
  const taken = bandTakenNames();
  const free = (name: string | undefined): boolean => !!name && !taken.has(name.toLowerCase());
  const p = activeProfile();
  const seats = castSeats();
  const last = seats.find((c) => c.id === lastSeat(gameData));
  if (last?.calling && free(last.name)) return `${CAST}${last.id}`;
  if (p) {
    const twin = seats.find((c) => c.saved);
    if (twin && free(twin.name)) return `${CAST}${twin.id}`;
    const name = bandName(p.sheet.name);
    if (goodBandName(name) && free(name) && !seats.some((c) => c.name.toLowerCase() === name.toLowerCase())) return `${SLOT}${slots().active}`;
  }
  const first = seats.find((c) => c.calling && free(c.name));
  return first ? `${CAST}${first.id}` : '';
}

/** The seat a setup describes: a name, a commander and a companion if the seat has one. */
function bandSeatFor(name: string): WarbandSeat | undefined {
  const s = app.bandSetup;
  if (!s) return undefined;
  const level = missions.find((m) => m.id === s.missionId)?.level ?? 1;
  let sheet: Sheet | undefined;
  let cast: WarbandSeat['c'];
  if (s.hero.startsWith(SLOT)) sheet = slots().slots[Number(s.hero.slice(SLOT.length))]?.sheet;
  else if (s.hero.startsWith(CAST)) {
    const c = castSeats().find((x) => x.id === s.hero.slice(CAST.length));
    sheet = c?.saved ?? (c?.calling ? callingSheet(gameData, c.name, c.calling, level, !!c.fixed) : undefined);
    // One of the family commands as themselves. The calling travels with the seat, and every device builds the commander from it.
    if (sheet && c?.companion && c.calling) cast = { id: c.companion, k: c.calling };
  } else {
    const cls = gameData.classes.find((c) => c.available && c.id === s.hero.slice(READY.length));
    if (cls) sheet = readyHero(gameData, cls.id, level, name);
  }
  const mates = s.mate ? [s.mate] : [];
  const y = callingsFor(callingsOf(), mates);
  return sheet ? { n: name, sh: sheet, p: mates, ...(y ? { y } : {}), ...(cast ? { c: cast } : {}) } : undefined;
}

/** The seat count and seat this setup is for. */
const bandSetupSeat = (): { n: number; seat: number } => {
  const s = app.bandSetup;
  return { n: s?.n ?? 2, seat: s?.join ? (s.join.seat ?? -1) : 0 };
};

/** Make the game, or take a seat in one. */
function bandGo(): void {
  const s = app.bandSetup;
  if (!s) return;
  const fail = (msg: string): void => {
    s.msg = msg;
  };
  s.msg = undefined;
  if (s.join) {
    // Seats taken since the invite was opened may have come through the room. The player sits in the first one still open.
    s.join.game = withHeld(s.join.game);
    if (s.join.seat === undefined || s.join.game.pl[s.join.seat]) s.join.seat = openSeats(s.join.game)[0];
    if (s.join.seat === undefined) return fail('Every seat has just been taken.');
  }
  const { n, seat } = bandSetupSeat();
  const myName = bandMyName();
  if (seat < 0 || !myName) return fail('Pick who you are first.');
  if (bandTakenNames().has(myName.toLowerCase())) return fail(`${myName} is in the game already. Pick someone else.`);
  const need = warbandMates(n, seat);
  if ((s.mate ? 1 : 0) !== need) return fail(need ? 'Pick a companion.' : 'This seat brings no companion.');
  if (s.join) {
    const mine = bandSeatFor(myName);
    if (!mine) return fail('Pick a commander.');
    const game = claimWarband(s.join.game, seat, mine);
    const read = readWarband(postDeps, game);
    if (!read.ok) return fail(read.error);
    app.band = { game: read.game, seat, seen: 0, at: Date.now() };
    if (mine.c) rememberSeat(gameData, mine.c.id);
  } else {
    const names = [myName, ...Array.from({ length: n - 1 }, (_, i) => openSeatName(i + 1))];
    if (!names.every(goodBandName)) return fail('Each first name starts with a letter and has no more than 20 characters.');
    if (new Set(names.map((x) => x.toLowerCase())).size !== n) return fail('Each player needs a different name.');
    const mine = bandSeatFor(myName);
    if (!mine) return fail('Pick a commander.');
    const game = startWarband({ id: newWarbandId(), seed: (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 1, mission: s.missionId, difficulty: app.difficulty, names, host: mine });
    const read = readWarband(postDeps, game);
    if (!read.ok) return fail(read.error);
    app.band = { game: read.game, seat: 0, seen: 0, at: Date.now() };
    if (mine.c) rememberSeat(gameData, mine.c.id);
  }
  const joined = !!s.join;
  app.bandSetup = undefined;
  app.bandNote = undefined;
  bandPersist();
  onlineSend(bandCode());
  bandRoute();
  // The last player to join holds the only copy with every seat taken. The others cannot start until it is posted.
  if (joined && app.band && !openSeats(app.band.game).length && !onlineRoomLive()) {
    app.bandStep = 'joined';
    app.screen = 'band-wait';
  }
}

/** The setup screen, from the state it keeps: who you are, and for the host, the game. */
function viewBandScreen(): string {
  const s = app.bandSetup;
  if (!s) return viewTitle();
  const join = s.join;
  const { n, seat } = bandSetupSeat();
  const mission = missions.find((m) => m.id === s.missionId);
  const level = mission?.level ?? 1;
  const open = activeProfile();
  const taken = bandTakenNames();
  const cast = castSeats();
  const chosen = s.hero.startsWith(CAST) ? cast.find((c) => c.id === s.hero.slice(CAST.length)) : undefined;
  const myName = bandMyName();
  const raceName = (id: string | undefined): string => raceOf(gameData, id)?.name ?? '';
  const className = (id: string | undefined): string => gameData.classes.find((c) => c.id === id)?.name ?? '';
  const pathName = (classId: string | undefined, specId: string | undefined): string => (classId && specId ? (specsOf(gameData, classId).find((x) => x.id === specId)?.name ?? '') : '');
  // A seat another device has taken shows that player's choice, not this device's.
  const claimed = (c: CastSeat): { picture: Portrait; classId: string } | undefined => {
    const k = (join?.game.pl ?? []).find((p) => p?.c?.id === c.id)?.c?.k;
    const entry = roster.find((x) => x.templateId === c.id);
    return k && entry ? { picture: castPicture(entry, c.name, level, k), classId: k.classId } : undefined;
  };
  const seats: WhoSeat[] = cast.map((c) => ({
    id: c.id,
    name: c.name,
    picture: claimed(c)?.picture ?? c.picture(level),
    classId: claimed(c)?.classId ?? c.classId,
    on: chosen?.id === c.id,
    zoom: c.zoom,
    flag: taken.has(c.name.toLowerCase()) || (!!c.alias && taken.has(c.alias.toLowerCase())) ? 'Taken' : !c.calling ? 'Ally' : s.mate && (baseContent.templates[s.mate]?.name ?? '').toLowerCase() === c.name.toLowerCase() ? 'With you' : undefined,
  }));
  const saved: WhoChoice[] = slots()
    .slots.map((p, i) => (p ? { id: `${SLOT}${i}`, label: `${p.sheet.name}, ${calling(p.sheet)}, level ${levelOf(p.sheet)}`, on: s.hero === `${SLOT}${i}`, disabled: taken.has(bandName(p.sheet.name).toLowerCase()) } : undefined))
    .filter((x) => !!x);
  // The card under the grid: the seat in hand, or the saved commander.
  let card: { name: string; role: string; line: string; change?: string | undefined; keep?: { id: string; label: string; note: string } | undefined } | undefined;
  let sub = '';
  if (chosen) {
    const k = chosen.saved ? undefined : chosen.calling;
    const path = pathName(k?.classId, k?.specId);
    sub = chosen.saved ? `${calling(chosen.saved)}, level ${levelOf(chosen.saved)}` : `${raceName(k?.raceId)} ${className(k?.classId)}${path ? `, ${path}` : ''}`.trim();
    const entry = chosen.companion ? roster.find((x) => x.templateId === chosen.companion) : undefined;
    const title = entry ? companionWords(entry).trait : '';
    const giftId = chosen.companion ? castDef(gameData, chosen.companion)?.gift?.ability : undefined;
    const gift = giftId ? baseContent.templates[chosen.companion ?? '']?.abilities.find((a) => a.id === giftId)?.name : undefined;
    const line = chosen.saved ? `${sub}. Your saved commander.` : `${title ? `${title}. ` : ''}${raceName(k?.raceId)} ${className(k?.classId)}${path ? `, ${path} path` : ''}.${gift ? ` Keeps ${gift}.` : ''}`;
    const keep = chosen.keep !== undefined && chosen.alias ? { id: chosen.id, label: chosen.keep >= 0 ? `Play as your saved ${chosen.alias}` : `Keep ${chosen.alias} as a saved commander`, note: chosen.keep >= 0 ? `Your saved ${chosen.alias} takes this seat, with his level and gear.` : `A saved ${chosen.alias} keeps his level, gear and spoils from battle to battle.` } : undefined;
    card = { name: chosen.name, role: chosen.role, line, change: chosen.companion && !chosen.fixed && !musterLocked() ? chosen.companion : undefined, keep };
  } else if (s.hero.startsWith(SLOT)) {
    const sheet = slots().slots[Number(s.hero.slice(SLOT.length))]?.sheet;
    if (sheet) {
      sub = `${calling(sheet)}, level ${levelOf(sheet)}`;
      card = { name: sheet.name, role: heroTemplate(gameData, sheet).role, line: `${sub}. Your saved commander.` };
    }
  }
  // A companion who shares a first name with a player would stand on the field as a second one of them.
  const atTable = new Set([...taken, ...(myName ? [myName.toLowerCase()] : [])]);
  const mates = fieldRoster().map((c) => {
    const mateName = baseContent.templates[c.templateId]?.name ?? c.templateId;
    return { id: c.templateId, label: `${mateName} (${fieldBase().templates[c.templateId]?.role ?? ''})`, on: s.mate === c.templateId, disabled: atTable.has(mateName.toLowerCase()) || atTable.has((seenAs(c.templateId) ?? mateName).toLowerCase()) || (join?.game.pl ?? []).some((p) => p?.p.includes(c.templateId)) };
  });
  if (s.mate && mates.some((c) => c.id === s.mate && c.disabled)) s.mate = undefined;
  const wantMate = seat >= 0 && warbandMates(n, seat) === 1;
  const ok = seat >= 0 && !!myName && !taken.has(myName.toLowerCase()) && warbandMates(n, seat) === (s.mate ? 1 : 0) && !!bandSeatFor(myName);
  const need = !myName ? 'Pick who you are first.' : wantMate && !s.mate ? 'Pick a companion to go on.' : undefined;
  const host = join?.game.pl.find((p) => !!p)?.n ?? '';
  const count = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  const here = (join?.game.pl ?? []).filter((p) => !!p).length;
  const difficulty = join ? join.game.d : app.difficulty;
  const hard = `${difficulty.charAt(0).toUpperCase()}${difficulty.slice(1)}`;
  const e = app.muster?.open ? companyView().editor : undefined;
  return viewWho({
    join: !!join,
    paperTitle: join ? `${host} calls you to the warband` : 'Call a warband',
    paperLine: join
      ? `${mission?.title ?? 'One battle'}. ${hard}. ${count[n]} seats, ${(count[here] ?? '').toLowerCase()} taken.`
      : `${mission?.title ?? 'One battle'}. ${hard}. ${count[n]} seats. Each player opens your invite on their own device and takes a seat.`,
    seats,
    card,
    saved,
    showSaved: !!s.saved || s.hero.startsWith(SLOT),
    host: join
      ? undefined
      : {
          n,
          missions: missions.filter((m) => m.order === 1 || missionOpen(open, m)).map((m) => ({ id: m.id, label: `${m.order}. ${m.title}`, on: s.missionId === m.id })),
          difficulty: (['easy', 'normal', 'hard'] as const).map((d) => ({ id: d, label: `${d.charAt(0).toUpperCase()}${d.slice(1)}`, on: app.difficulty === d })),
        },
    mates,
    mateNote: waitingNote(),
    mateWanted: wantMate,
    go: { title: myName ? `${join ? 'Take the seat' : 'Make the invite'} as ${myName}` : join ? 'Take the seat' : 'Make the invite', sub },
    ok,
    need,
    msg: s.msg,
    shut: cast.filter((c) => !c.calling).map((c) => `${c.name} is ready-made and comes along as a companion, so that seat stays shut.`).join(' '),
    editor: e ? companyEditor(e) : '',
  });
}

/** The muster and the wait: the seats, and the link to post. */
function viewBandStatus(): string {
  const b = app.band;
  if (!b) return viewTitle();
  const g = b.game;
  const mission = missions.find((m) => m.id === g.m);
  const share = bandShareBox();
  const note = app.bandNote;
  if (app.screen === 'band-muster') {
    const seats: SeatLine[] = g.nm.map((name, i) => ({ name, me: i === b.seat, state: g.pl[i] ? 'joined' : 'open', ...(g.pl[i] ? { calling: calling(g.pl[i]!.sh), face: seatFace(g.pl[i], mission?.level ?? 1) } : {}) }));
    return viewBandMuster({ mission: mission?.title ?? '', difficulty: g.d, seats, share, note });
  }
  const d = app.duel;
  const state = d?.state;
  const battle = d?.band?.battle;
  if (!state || !battle) return viewTitle();
  if (app.bandStep) {
    const others = g.nm.filter((_, i) => i !== b.seat);
    return viewBandPost({ step: app.bandStep, mission: mission?.title ?? '', turn: state.turn, others, share, mine: seatStanding(battle, state, b.seat) && !g.q[String(b.seat)] });
  }
  const seats: SeatLine[] = g.nm.map((name, i) => ({ name, me: i === b.seat, state: !seatStanding(battle, state, i) ? 'fallen' : g.q[String(i)] ? 'sealed' : 'waiting', ...(g.pl[i] ? { calling: calling(g.pl[i]!.sh), face: seatFace(g.pl[i], mission?.level ?? 1) } : {}) }));
  const fallen = !seatStanding(battle, state, b.seat);
  return viewBandWait({ mission: mission?.title ?? '', turn: state.turn, maxTurns: state.maxTurns, seats, share, mineSealed: !!g.q[String(b.seat)], fallen, note, ...(fallen ? { watch: bandWatch(state) } : {}) });
}

/** The field as a fallen player sees it: the board and the map key, with no orders and nothing to tap. */
function bandWatch(game: GameState): string {
  const visible = visibleHexes(game, 'player', sight(game));
  const board = renderBoard(content, game, {
    visible,
    selectedId: undefined,
    orders: new Map(),
    banner: banner().colour,
    crest: banner().crest,
    showThreat: false,
    allies: new Set(game.units.filter((u) => u.side === 'player').map((u) => u.id)),
  });
  return `<div class="panel"><h3>The field, turn ${game.turn}</h3>
    <div class="board-wrap field-${fieldFor(Object.values(game.map.terrain))}" style="pointer-events:none">${board}</div>
    <div class="legend"><span>The warband: grey-blue</span><span>Enemy: red, dashed edge</span><span>Dark shade: fog, out of sight</span></div></div>`;
}

/** The warband games this device remembers, newest first. */
function bandGames(): { id: string; title: string; about: string; done: boolean }[] {
  return Object.values(bandRecs())
    .sort((a, c) => c.at - a.at)
    .map((r) => {
      const turns = r.game.l.length;
      const open = openSeats(r.game).length;
      const done = bandFinished(r.game);
      return {
        id: r.game.id,
        title: `${missions.find((m) => m.id === r.game.m)?.title ?? 'A battle'}, ${r.game.n} players`,
        about: `You are ${r.game.nm[r.seat]}. ${turns} ${turns === 1 ? 'turn' : 'turns'} played, ${open ? `${open} ${open === 1 ? 'seat' : 'seats'} open` : 'every seat taken'}${done ? '. The battle is over' : ''}.`,
        done,
      };
    });
}

const finishedMemo = new Map<string, boolean>();
/** Whether a game has been fought to its end. */
function bandFinished(g: WarbandGame): boolean {
  const k = `${g.id}:${g.l.length}:${g.pl.filter((p) => !!p).length}`;
  let done = finishedMemo.get(k);
  if (done === undefined) {
    const outcome = bandField(g)?.state.outcome;
    done = outcome !== undefined && outcome !== 'ongoing';
    finishedMemo.set(k, done);
  }
  return done;
}

/** The duel's own last line, in place of victory or defeat, which would be true for one reader only. */
function duelReport(before: GameState, after: GameState, events: Parameters<typeof reportLines>[3]): Report {
  const report = makeReport(before, after, events);
  const d = app.duel;
  const result = duelResult(d?.state ?? after);
  report.lines = report.lines.filter((l) => !/^<strong>(VICTORY|DEFEAT)\.<\/strong>$/.test(l));
  // One of the two at the table has won, so a duel never ends on the losing tune.
  report.cues = report.cues?.map((c) => (c === 'defeat' ? 'victory' : c));
  if (d && result) report.lines.push(`<strong>${result === 'draw' ? 'The duel is drawn.' : `${esc(d.players[result === 'first' ? 0 : 1].name)} holds the green.`}</strong>`);
  return report;
}

/** One player seals. The first hands the device over. The second's seal resolves the turn for both. */
function duelSeal(): void {
  const d = app.duel;
  if (!d || d.state.outcome !== 'ongoing') return;
  const orders = [...app.orders.values()];
  app.orders = new Map();
  app.history = [];
  app.selectedId = undefined;
  app.inspectId = undefined;
  if (d.turn === 0) {
    d.sealed = orders;
    d.turn = 1;
    app.screen = 'handover';
    return;
  }
  const before = d.state;
  const result = resolveTurn(content, before, d.sealed ?? [], orders);
  d.state = result.state;
  delete d.sealed;
  d.reports = [duelReport(before, result.state, result.events), duelReport(flipState(before), flipState(result.state), result.events)];
  // The second player holds the device, so they read their report now.
  app.game = flipState(result.state);
  app.report = d.reports[1];
  d.reports[1] = undefined;
}

function seal(): void {
  const report = resolveWith([...app.orders.values()]);
  const game = app.game;
  if (!report || !game) return;
  app.report = report;
  app.orders = new Map();
  app.history = [];
  app.selectedId = undefined;
  app.inspectId = undefined;
  app.spying = false;
  if (game.outcome === 'ongoing') saveBattle();
  else if (app.mission && !app.practice) {
    app.score = scoreBattle(app.mission, game, false, wagerBonus(app.mission, game));
    recordScore(app.mission, game, app.score);
  }
}

/** Have the battle fought by the bot. Every turn report is kept, and the score is halved. */
function simulate(): void {
  const mission = app.mission;
  if (!app.game || !mission || app.practice) return;
  app.simulated = true;
  app.simReports = [];
  app.orders = new Map();
  while (app.game.outcome === 'ongoing') {
    const report = resolveWith(planOrders(content, app.game, 'player', 'normal', 1));
    if (!report) break;
    app.simReports.push(report);
  }
  app.score = scoreBattle(mission, app.game, true, wagerBonus(mission, app.game));
  recordScore(mission, app.game, app.score);
  app.screen = 'simulated';
}

/** Bonus score for a wager won. Nothing without a wager, and nothing for a wager lost. */
function wagerBonus(mission: MissionData, state: GameState): number {
  const g = gambitById(app.gambit);
  return g && gambitWon(g, mission, state) ? g.bonus : 0;
}

/**
 * The Chronicler's unannounced moments: a word in the margin of the turn report when something
 * notable happens for the first time. Two at most in a battle.
 */
function asideFor(before: GameState, after: GameState): string | undefined {
  if (app.practice || after.outcome !== 'ongoing' || app.asides.length >= 2) return undefined;
  const hero = after.units.find((u) => u.isHero);
  const events: [string, boolean][] = [
    ['allyFell', after.stats.playerLosses > before.stats.playerLosses],
    ['enemySurrendered', after.stats.enemySurrendered > before.stats.enemySurrendered],
    ['heroHurt', !!hero && hero.state === 'active' && hero.hp * 5 < hero.maxHp * 2],
    ['enemyFooled', after.stats.enemyAttacksWasted - before.stats.enemyAttacksWasted >= 2],
  ];
  const hit = events.find(([id, on]) => on && !app.asides.includes(id));
  if (!hit) return undefined;
  app.asides.push(hit[0]);
  return fill(pick(chronicler.asides[hit[0]], after.seed + after.turn), chroniclerVars());
}

function recordScore(mission: MissionData, state: GameState, score: ScoreBreakdown): void {
  const profile = activeProfile();
  if (!profile) return;
  const won = state.outcome === 'victory';
  app.lastScore = undefined;
  app.delve = undefined;
  const run = delveOf(mission.id);
  if (isDungeon(mission.id)) {
    recordRoom(profile, mission, state, score, run);
    return;
  }
  if (won) {
    // Each score carries what a replay needs to confirm it: seed, rules version, order log and the sheet.
    const entry: ScoreEntry = {
      missionId: mission.id,
      difficulty: state.difficulty,
      total: score.total,
      seed: state.seed,
      rulesVersion: state.rulesVersion,
      log: state.log,
      name: profile.sheet.name,
      race: profile.sheet.raceId,
      className: profile.sheet.classId,
      specialisation: profile.sheet.specId ?? null,
      level: levelOf(profile.sheet),
      sheet: profile.sheet,
      party: app.party,
      ...(callingsFor(callingsOf(), app.party) ? { callings: callingsFor(callingsOf(), app.party)! } : {}),
      ...(app.choice ? { choice: app.choice } : {}),
      ...(app.gambit ? { gambit: app.gambit } : {}),
      ...(app.simulated ? { simulated: true } : {}),
      ...(app.dispatch ? { week: app.dispatch } : {}),
      date: new Date().toISOString(),
    };
    store(STORE.scores, [...allScores(), entry].slice(-MAX_SCORES));
    app.lastScore = entry;
  }
  // The Weekly Dispatch is fought for the board alone: no experience, no gear, no campaign progress.
  app.rare = [];
  app.tamed = [];
  app.joined = [];
  app.bred = [];
  if (app.dispatch) {
    app.xp = undefined;
    app.loot = [];
    return;
  }
  const style = styleOf(state);
  const result = recordResult(profile, { missionId: isSkirmish(mission.id) ? 'skirmish' : mission.id, honour: mission.honour, won, total: score.total, difficulty: state.difficulty, turns: state.turn - 1, ...(style ? { style } : {}) }, Date.now());
  app.xp = result.xp;
  delete app.tierSeen;
  // A campaign mission won for the first time may bring a companion to the company.
  if (result.profile.wins[mission.id] !== undefined) app.joined = joinsAfter(roster, mission.id, profile.wins).map((c) => c.templateId);
  // Gear: what the defeated dropped is kept at once. The choice of three waits for the commander.
  let next = result.profile;
  app.loot = rollDrops(gameData.loot, content, mission, state).map((d) => {
    const status = compare(next.gear ?? {}, d.id, d.tier);
    const got = takeGear(gameData, next.gear ?? {}, next.sheet, d.id, d.tier);
    next = { ...next, gear: got.owned, sheet: got.sheet };
    return { ...d, status };
  });
  const options = rollSpoils(gameData.loot, mission, state, score.gambit > 0);
  if (options.length) next = { ...next, spoils: { missionId: mission.id, options } };
  // Rare mounts are earned by feats, never found. A feat that takes several battles is counted here.
  const facts: BattleFacts = {
    missionId: mission.id,
    kind: isSkirmish(mission.id) ? 'skirmish' : missions.some((m) => m.id === mission.id) ? 'campaign' : 'other',
    last: mission.id === bookOne[bookOne.length - 1]?.id,
    won,
    difficulty: state.difficulty,
    lost: state.units.filter((u) => u.side === 'player' && !u.summonerId && u.state !== 'active').length,
    wagerWon: score.gambit > 0,
    simulated: !!app.simulated,
    level: levelOf(profile.sheet),
    campaignDone: campaignDone(next),
  };
  const feats = noteFeats(next.feats, facts);
  next = { ...next, feats };
  for (const id of rareEarned(feats, facts)) {
    if ((next.gear ?? {})[id] !== undefined) continue;
    const got = takeGear(gameData, next.gear ?? {}, next.sheet, id, RARE_TIER);
    next = { ...next, gear: got.owned, sheet: got.sheet };
    app.rare.push(id);
  }
  // A wild beast tamed in a battle that was won goes home with the company.
  app.tamed = [];
  if (won) {
    for (const w of state.wild ?? []) {
      if (w.tamedBy !== 'player' || next.beasts?.includes(w.templateId) || !gameData.wild?.some((x) => x.id === w.templateId)) continue;
      next = { ...next, beasts: [...(next.beasts ?? []), w.templateId] };
      app.tamed.push(w.templateId);
    }
  }
  next = giveBred(next);
  writeProfile(slots().active, next);
}

/** Give the commander every bred mount their level has earned and does not hold. An empty saddle takes the first at once. */
function giveBred(p: Profile): Profile {
  let next = p;
  for (const id of bredDue(gameData, levelOf(next.sheet), next.gear ?? {})) {
    const got = takeGear(gameData, next.gear ?? {}, next.sheet, id, BRED_TIER);
    if (!got.kept) continue;
    next = { ...next, gear: got.owned, sheet: got.sheet };
    app.bred = [...(app.bred ?? []), id];
  }
  return next;
}

/**
 * Close a dungeon room. A win moves the delve one room on with the party as the battle left it.
 * The boss's fall clears the dungeon: its honour, its gear and a best total are recorded. A loss ends the delve.
 * Rooms do not go to the Hall of Commanders: a room's battle depends on the rooms before it.
 */
function recordRoom(profile: Profile, mission: MissionData, state: GameState, score: ScoreBreakdown, run: Run | undefined): void {
  const won = state.outcome === 'victory';
  const style = styleOf(state);
  const room = run?.room ?? 0;
  const boss = room === BOSS_ROOM;
  const total = Math.min(4000, runTotal([...(run?.scores ?? []), score.total]));
  const result = recordResult(
    profile,
    { missionId: won && boss && run ? clearKey(run.id) : 'dungeon-room', honour: won && boss ? mission.honour : '', won, total: boss ? total : score.total, difficulty: state.difficulty, turns: state.turn - 1, repeat: !boss, ...(style ? { style } : {}) },
    Date.now(),
  );
  app.xp = result.xp;
  delete app.tierSeen;
  app.rare = [];
  app.tamed = [];
  app.joined = [];
  app.bred = [];
  let next = result.profile;
  app.loot = rollDrops(gameData.loot, content, mission, state).map((d) => {
    const status = compare(next.gear ?? {}, d.id, d.tier);
    const got = takeGear(gameData, next.gear ?? {}, next.sheet, d.id, d.tier);
    next = { ...next, gear: got.owned, sheet: got.sheet };
    return { ...d, status };
  });
  const options = rollSpoils(gameData.loot, mission, state, false);
  if (options.length) next = { ...next, spoils: { missionId: mission.id, options } };
  const deeper = run && won ? afterRoom(run, state, app.opts?.party?.length ?? PARTY_OF_FOUR, score.total, app.party) : undefined;
  if (deeper) next = { ...next, dungeon: deeper };
  else delete next.dungeon;
  if (run) app.delve = { dungeonId: run.id, room, ...(won && boss ? { cleared: total } : {}), ...(won ? {} : { lost: true }) };
  next = giveBred(next);
  writeProfile(slots().active, next);
}

const PARTY_OF_FOUR = 4;

/** The first book is the campaign that ends with the letter. The second book is extra. */
const campaignDone = (p: Profile | undefined): boolean => !!p && bookOne.every((m) => p.wins[m.id]);

/* ---------- order helpers ---------- */

function currentAbility(u: Unit): string | undefined {
  const all = abilitiesOf(content, u);
  const chosen = app.abilityChoice.get(u.id);
  if (chosen && all.some((a) => a.id === chosen)) return chosen;
  return all[0]?.id;
}

function plannedEnd(u: Unit): { q: number; r: number } {
  const o = app.orders.get(u.id);
  const last = o?.path[o.path.length - 1];
  return last ?? u.pos;
}

/** A copy of the state with the player's planned moves applied, for predictions. */
function plannedState(game: GameState): GameState {
  return { ...game, units: game.units.map((u) => (u.side === 'player' && isActive(u) ? { ...u, pos: plannedEnd(u) } : u)) };
}

function effectWords(e: Effect): string {
  switch (e.kind) {
    case 'shield':
      return `shield ${e.amount}`;
    case 'ward':
      return `${e.substance} ward ${e.amount}`;
    case 'dot':
      return `${e.amount} ${DAMAGE_LABEL[e.dtype]} per turn for ${e.turns} turns`;
    case 'dr':
      return `takes ${e.percent}% less damage for ${e.turns} turn${e.turns === 1 ? '' : 's'}`;
    case 'taunt':
      return 'taunts nearby enemies';
    case 'stun':
    case 'silence':
    case 'root':
    case 'slow':
    case 'haste':
    case 'stealth': {
      const word = { stun: 'stuns', silence: 'silences', root: 'roots', slow: 'slows', haste: 'hastens', stealth: 'hides' }[e.kind];
      return `${word} for ${e.turns} turn${e.turns === 1 ? '' : 's'}`;
    }
    case 'transform':
      return e.templateId ? `changes shape for ${e.turns} turn${e.turns === 1 ? '' : 's'}` : 'returns to its own shape';
    case 'decoy':
      return `leaves a double for ${e.turns} turn${e.turns === 1 ? '' : 's'}`;
    case 'cleanse':
      return `clears ${e.amount} harmful effect${e.amount === 1 ? '' : 's'}`;
    case 'dispel':
      return `strips ${e.amount} enchantment${e.amount === 1 ? '' : 's'}`;
    case 'knockback':
      return `throws back ${e.hexes} hex${e.hexes === 1 ? '' : 'es'}`;
    case 'swap':
      return 'swaps places';
    case 'rewind':
      return 'turns back time';
    case 'heal':
      return `heals ${e.amount}`;
    case 'convert':
      return 'turns blows into a slow burn';
    case 'rest':
      return `then rests ${e.turns} turn${e.turns === 1 ? '' : 's'}`;
    case 'movement':
      return e.mode === 'glide' ? 'glides' : e.mode === 'blink' ? 'blinks' : 'charges';
    case 'summon':
    case 'minion':
      return 'calls an ally';
    case 'resurrect':
      return 'raises the fallen';
    case 'terrain':
      return 'reshapes the ground';
    case 'portal':
      return 'opens a portal';
    case 'conjure':
      return 'conjures an item';
    case 'morale':
      return `shakes morale by ${e.amount}`;
    case 'tame':
      return 'tames a wild beast';
    case 'calm':
      return 'wipes all threat';
    case 'recoil':
      return 'costs some of its own HP';
    case 'drain':
      return 'drains HP';
    case 'damage':
      return `${e.amount} ${DAMAGE_LABEL[e.dtype]} damage`;
  }
}

function predict(game: GameState, o: Order): { text: string; warn: boolean } {
  const u = getUnit(game, o.unitId);
  if (!u) return { text: '', warn: false };
  const ab = ability(content, u, o.abilityId);
  const moveText = o.path.length ? 'moves' : 'holds position';
  if (!ab) return { text: o.path.length ? 'moves, then braces' : 'braces (takes less damage)', warn: false };
  const planned = plannedState(game);
  const me = getUnit(planned, u.id) ?? u;
  if (ab.target === 'hex') {
    if (!o.targetHex) return { text: `${moveText}. ${ab.name}: tap a hex to aim it`, warn: true };
    const d = distance(me.pos, o.targetHex);
    if (d > reachOf(game, ab)) return { text: `${ab.name} at ${grid(o.targetHex)}: out of reach from there (${d} hexes, range ${reachOf(game, ab)})`, warn: true };
    return { text: `${moveText}, ${ab.name} at ${grid(o.targetHex)}: ${ab.effects.map(effectWords).join('; ')}`, warn: false };
  }
  if (!o.targetId) return { text: `${moveText}. ${ab.name}: choose a target`, warn: true };
  const target = getUnit(game, o.targetId);
  if (!target) return { text: `${moveText}, ${ab.name}`, warn: true };
  const tgt = getUnit(planned, target.id) ?? target;
  const d = distance(me.pos, tgt.pos);
  if (d > reachOf(game, ab)) return { text: `${ab.name} on ${target.name}: out of reach from there (${d} hexes, range ${reachOf(game, ab)})`, warn: true };
  const parts: string[] = [];
  for (const e of ab.effects) {
    if (e.kind === 'damage') {
      const hit = hitDamage(content, planned, me, tgt, e.amount, e.dtype);
      parts.push(`${hit.amount} ${DAMAGE_LABEL[e.dtype]}${hit.flanked ? ', flanked' : ''}${hit.amount >= tgt.hp ? ', would fell it' : ''}`);
    } else if (e.kind === 'heal') parts.push(tgt.hp >= tgt.maxHp ? 'already at full health' : `heals up to ${Math.min(e.amount, tgt.maxHp - tgt.hp)}`);
    else parts.push(effectWords(e));
  }
  const who = target.id === u.id ? '' : ` on ${target.name}`;
  const caveat = ab.target === 'enemy' ? ' if it stays put' : '';
  return { text: `${moveText}, ${ab.name}${who}: ${parts.join('; ')}${caveat}`, warn: false };
}

function threatHexes(game: GameState, visible: Set<string>): Set<string> {
  const out = new Set<string>();
  for (const e of activeUnits(game, 'enemy')) {
    if (e.decoy || !seesUnit(game, 'player', visible, e)) continue;
    const t = template(content, e);
    const range = Math.max(...t.abilities.filter((a) => a.target === 'enemy').map((a) => reachOf(game, a)), 1);
    const reach = reachable(game, e, moveAllowance(e, t.move));
    for (const node of reach.values()) {
      if (!node.land) continue;
      for (const k of Object.keys(game.map.terrain)) {
        if (distance(node.hex, fromKey(k)) <= range) out.add(k);
      }
    }
  }
  return out;
}

/* ---------- spies and objectives ---------- */

function spiesLeft(): number {
  return Math.max(0, (app.mission?.spyTokens ?? 0) - app.spies.length);
}

/**
 * What a spy reports about one enemy this turn. The enemy plans from the field alone and never
 * from the player's orders, so its order can be worked out before the player seals.
 */
function spyReport(game: GameState, unitId: string): string {
  const u = getUnit(game, unitId);
  if (!u || !isActive(u)) return '';
  const order = planOrders(content, game, 'enemy', game.difficulty).find((o) => o.unitId === unitId);
  const end = order?.path[order.path.length - 1];
  const ab = order?.abilityId ? ability(content, u, order.abilityId) : undefined;
  const target = order?.targetId ? getUnit(game, order.targetId) : undefined;
  const parts: string[] = [];
  if (end) parts.push(`moves to ${grid(end)}`);
  if (ab) parts.push(`uses ${ab.name}${target && target.id !== u.id ? ` on ${target.name}` : order?.targetHex ? ` at ${grid(order.targetHex)}` : ''}`);
  return `${u.name} ${parts.length ? parts.join(' and ') : 'holds its ground and braces'}.`;
}

/** Where each of the dispatch's orders stands right now. */
function objectiveProgress(game: GameState, o: GameState['objectives'][number]): string {
  switch (o.kind) {
    case 'rout':
      return `${activeUnits(game, 'enemy').filter((u) => !u.decoy && !u.summonerId).length} of the enemy still stand, by last report`;
    case 'capture': {
      const s = game.supply.find((x) => x.id === o.target);
      return s ? `the flag at ${grid(s.pos)}` : '';
    }
    case 'hold': {
      const s = game.supply.find((x) => x.id === o.target);
      return `held ${Math.min(o.value ?? 1, game.holds[o.target ?? ''] ?? 0)} of ${o.value ?? 1} turns${s ? `, the flag at ${grid(s.pos)}` : ''}`;
    }
    case 'hold-out':
      return `turn ${Math.min(game.turn, o.value ?? game.maxTurns)} of ${o.value ?? game.maxTurns}`;
    case 'turn-limit':
      return `turn ${game.turn} of ${o.value ?? game.maxTurns}`;
    case 'no-losses':
      return game.stats.playerLosses ? `${game.stats.playerLosses} lost` : 'nobody lost so far';
    case 'spare':
      return `${game.stats.enemyFallen} killed so far`;
    case 'hero-survives':
      return '';
  }
}

/** A wild beast on the field: where it stands and whom it will answer. */
function viewWild(game: GameState): string {
  const lines = (game.wild ?? [])
    .filter((w) => !w.tamedBy)
    .map((w) => {
      const t = content.templates[w.templateId];
      return t ? `<p class="wild-note"><strong>Wild ${esc(t.name)} at ${esc(grid(w.pos))}.</strong> It answers a Naturalist of level ${w.level}${w.dragon ? ' who speaks to dragons' : ''}. It harms no one until it is tamed.</p>` : '';
    });
  return lines.join('');
}

function viewObjectives(game: GameState): string {
  const failed = (o: GameState['objectives'][number]): boolean =>
    (o.kind === 'no-losses' && game.stats.playerLosses > 0) || (o.kind === 'spare' && game.stats.enemyFallen > (o.value ?? 0)) || (o.kind === 'turn-limit' && game.turn > (o.value ?? game.maxTurns));
  return `<div class="panel"><h3>Orders from the dispatch</h3><ul class="objective-list">${game.objectives
    .map((o) => {
      const progress = objectiveProgress(game, o);
      const done = (o.kind === 'hold' || o.kind === 'capture') && objectiveMet(game, o.id);
      // In a warband every player has a commander. The battle is lost only when all of them have fallen.
      const text = app.duel?.band && o.kind === 'hero-survives' ? 'Keep at least one commander standing. The battle is lost when every commander has fallen.' : o.text;
      return `<li class="${done ? 'done' : failed(o) ? 'muted' : ''}">${esc(text)}${o.optional ? ' <em>(optional)</em>' : ''}${failed(o) ? ' <em>Missed.</em>' : progress ? `<br><span class="muted">${esc(progress[0]?.toUpperCase() + progress.slice(1))}.</span>` : ''}</li>`;
    })
    .join('')}</ul>${viewWild(game)}${viewConditions(game)}</div>`;
}

/** What the weather, the hour and the wager have changed on this field. */
function viewConditions(game: GameState): string {
  const lines: string[] = [];
  const hexes = (n: number): string => `${Math.abs(n)} ${Math.abs(n) === 1 ? 'hex' : 'hexes'} ${n < 0 ? 'less' : 'more'}`;
  const c = game.conditions;
  if (c?.vision) lines.push(`Your party sees ${hexes(c.vision)}.`);
  if (c?.ranged) lines.push(`Ranged attacks reach ${hexes(c.ranged)}.`);
  if (game.twist?.kind === 'fire' && game.turn < game.twist.turn) lines.push(`Every wood and thicket burns at the end of turn ${game.twist.turn - 1}.`);
  const g = gambitById(app.gambit);
  if (g && app.mission) lines.push(`Wager, ${g.name}: ${fill(g.terms, { turns: String(gambitTurns(app.mission)) })}`);
  return lines.length ? `<p class="conditions">${lines.map(esc).join('<br>')}</p>` : '';
}

/* ---------- input ---------- */

function onClick(ev: Event): void {
  const el = ev.target instanceof Element ? ev.target : null;
  if (!el) return;
  const actionEl = el.closest<HTMLElement>('[data-action]');
  if (actionEl) {
    const action = actionEl.dataset.action ?? '';
    handleAction(action, actionEl.dataset);
    soundFor(action, actionEl.dataset);
    render();
    return;
  }
  const unitEl = el.closest<SVGElement>('[data-unit]');
  const hexEl = el.closest<SVGElement>('[data-hex]');
  if (app.screen === 'battle' && app.game && !app.report && (unitEl || hexEl)) {
    let hexKey = hexEl?.dataset.hex;
    if (unitEl?.dataset.unit) {
      const u = getUnit(app.game, unitEl.dataset.unit);
      if (u) hexKey = key(u.pos);
    }
    if (hexKey) {
      tapHex(hexKey);
      play('select');
    }
    render();
  }
}

/** The sound a button makes, after it has done its work. Silent unless the player turned sound on. */
function soundFor(action: string, data: DOMStringMap): void {
  if (action === 'toggle-setting') {
    if (data.key !== 'sound') return play('tap');
    setSound(app.settings.sound);
    // Turning sound on answers with a sound, so the player knows it works.
    return play('reward');
  }
  // A slot or a closed ability that fought no turn makes no sound of battle.
  if ((action === 'clash-pick' || action === 'clash-slot') && !app.clash?.fresh) return play('tap');
  if (action === 'seal' || action === 'clash-pick' || action === 'clash-slot') {
    // The seal comes down, then the turn is heard in the order it was fought.
    play('seal');
    return playAll(action === 'seal' ? (app.report?.cues ?? []) : lastCues, 0.35);
  }
  if (action === 'simulate' && app.game && app.game.outcome !== 'ongoing') return play(app.game.outcome === 'victory' ? 'victory' : 'defeat');
  const cue = cueForAction(action);
  if (cue) play(cue);
}

function tapHex(k: string): void {
  const game = app.game;
  if (!game) return;
  const h = fromKey(k);
  const vis = visibleHexes(game, 'player', sight(game));
  const occupant = unitAt(game, h);
  const u = occupant && seesUnit(game, 'player', vis, occupant) ? occupant : undefined;
  const sel = app.selectedId ? getUnit(game, app.selectedId) : undefined;

  // Spending a spy token: the next tap on a visible enemy reads its order for this turn.
  if (app.spying) {
    app.spying = false;
    if (u && u.side === 'enemy' && spiesLeft() > 0 && !app.spies.some((x) => x.turn === game.turn && x.unitId === u.id)) {
      app.spies.push({ turn: game.turn, unitId: u.id });
      app.inspectId = u.id;
      saveBattle();
    }
    return;
  }

  // Aiming a hex ability: the next tap picks the hex.
  if (sel && app.aiming) {
    const aimed = ability(content, sel, currentAbility(sel));
    app.aiming = false;
    if (aimed?.target === 'hex' && terrainAt(game, h)) {
      pushHistory();
      const o = app.orders.get(sel.id) ?? { unitId: sel.id, path: [] };
      app.orders.set(sel.id, { unitId: sel.id, path: o.path, abilityId: aimed.id, targetHex: h });
      return;
    }
  }

  if (!sel) {
    if (u && commands(u)) app.selectedId = u.id;
    app.inspectId = u?.id;
    return;
  }
  const abId = currentAbility(sel);
  const ab = ability(content, sel, abId);
  const order = app.orders.get(sel.id) ?? { unitId: sel.id, path: [] };

  if (u && u.id === sel.id) {
    pushHistory();
    if (ab?.target === 'self') app.orders.set(sel.id, { ...order, abilityId: ab.id, targetId: sel.id });
    else app.orders.set(sel.id, { ...order, path: [] });
    return;
  }
  if (u && u.side === 'player') {
    if (ab?.target === 'ally') {
      pushHistory();
      app.orders.set(sel.id, { ...order, abilityId: ab.id, targetId: u.id });
    } else {
      if (commands(u)) app.selectedId = u.id;
      app.inspectId = u.id;
    }
    return;
  }
  if (u && u.side === 'enemy') {
    app.inspectId = u.id;
    const attack = ab?.target === 'enemy' ? ab : abilitiesOf(content, sel).find((a) => a.target === 'enemy' && (sel.cooldowns[a.id] ?? 0) === 0 && chargesLeft(sel, a) > 0);
    if (attack && (sel.cooldowns[attack.id] ?? 0) === 0) {
      pushHistory();
      app.abilityChoice.set(sel.id, attack.id);
      app.orders.set(sel.id, { ...order, abilityId: attack.id, targetId: u.id });
    }
    return;
  }
  const reach = reachable(game, sel, moveAllowance(sel, template(content, sel).move));
  if (reach.get(k)?.land) {
    pushHistory();
    app.orders.set(sel.id, { ...order, path: pathTo(reach, h) });
    return;
  }
  app.selectedId = undefined;
  app.inspectId = undefined;
}

/** What the online panel needs to know of the game. */
const onlineView = (): OnlineView => ({ name: heroName(), outCode: app.post?.out?.code, missions: missions.map((m) => ({ id: m.id, title: m.title })) });

function handleAction(action: string, data: DOMStringMap): void {
  if (action.startsWith('online-')) return onlineAction(action, onlineView());
  switch (action) {
    case 'dismiss-dedication':
      store(STORE.seenDedication, true);
      app.screen = 'title';
      break;
    case 'show-dedication':
      app.screen = 'dedication';
      break;
    case 'quick-start':
      quickStart(data.slot !== undefined ? Number(data.slot) : undefined);
      break;
    case 'create':
      openCreator(data.slot !== undefined ? Number(data.slot) : (app.pick?.slot ?? undefined));
      if (app.screen === 'creator') app.pick = undefined;
      break;
    case 'pick-look': {
      // A new class keeps the people and the name. The path falls to the first the class offers.
      const f = figureOf(data.id);
      if (app.pick && f && f.look !== app.pick.look) {
        const raceId = app.pick.raceId ?? figureOf(app.pick.look)?.raceId ?? f.raceId;
        const shut = shutWords(raceId, f.classId);
        app.pick.said = shut;
        if (shut) break;
        app.pick.raceId = raceId;
        app.pick.look = f.look;
        app.pick.specId = specsOf(gameData, f.classId)[0]?.id;
      }
      break;
    }
    case 'pick-shut':
      // A closed class does not select. The board says why.
      if (app.pick) app.pick.said = shutWords(app.pick.raceId ?? figureOf(app.pick.look)?.raceId, data.id);
      break;
    case 'pick-race': {
      const race = gameData.races.find((r) => r.id === data.id);
      const f = figureOf(app.pick?.look);
      if (!app.pick || !f || !race) break;
      app.pick.raceId = race.id;
      app.pick.said = undefined;
      // A people who close the class in hand take up their first open kindred calling, and the board says so.
      const open = openClassFor(race, gameData.classes, f.classId);
      const next = open && open !== f.classId ? figureList().find((x) => x.classId === open) : undefined;
      if (next) {
        app.pick.said = `${shutWords(race.id, f.classId) ?? ''} The choice moved to ${gameData.classes.find((c) => c.id === open)?.name ?? ''}.`;
        app.pick.look = next.look;
        app.pick.specId = specsOf(gameData, next.classId)[0]?.id;
      }
      break;
    }
    case 'pick-next':
      if (app.pick) {
        app.pick.step = 'path';
        app.pick.said = undefined;
      }
      break;
    case 'pick-back':
      if (app.pick) app.pick.step = 'who';
      break;
    case 'pick-quit':
      app.pick = undefined;
      app.screen = app.bandSetup ? 'band-setup' : 'title';
      break;
    case 'pick-turn': {
      const p = pickPicture();
      if (app.pick && p && (data.id === '1' || data.id === '-1')) app.pick.view = turnView(p, app.pick.view ?? 'front', data.id === '1' ? 1 : -1);
      break;
    }
    case 'pick-spec': {
      const f = figureOf(app.pick?.look);
      if (app.pick && f && specsOf(gameData, f.classId).some((x) => x.id === data.id)) {
        app.pick.specId = data.id;
        const raceId = app.pick.raceId ?? f.raceId;
        const look = raceId === f.raceId ? f.look : undefined;
        // A path with a painting of its own is shown when picked: the view moves to level 10, where the path is taken up.
        if ((app.pick.tier ?? 't1') === 't1' && pathHasLook({ name: app.pick.name, raceId, classId: f.classId, specId: data.id, xp: 0, look, gender: app.pick.gender ?? shownGender({ raceId, classId: f.classId, look }) })) app.pick.tier = 't2';
      }
      break;
    }
    case 'pick-gender':
      // The switch changes the painting on the stage. It changes no number, no ability and no line of story.
      if (app.pick && (data.id === 'm' || data.id === 'f')) app.pick.gender = data.id;
      break;
    case 'pick-tier':
      if (app.pick && (data.id === 't1' || data.id === 't2' || data.id === 't3')) app.pick.tier = data.id;
      break;
    case 'pick-go':
      finishPick();
      break;
    case 'muster':
      if (activeProfile()) {
        app.muster = { draft: {} };
        app.afterMuster = undefined;
        app.screen = 'muster';
      }
      break;
    case 'muster-open':
      if (app.muster && !musterLocked() && roster.some((c) => c.chooses && c.templateId === data.id)) {
        app.muster.open = data.id;
        app.muster.tier = 't1';
        app.muster.opening = true;
      }
      break;
    case 'muster-close':
      if (app.muster) {
        app.muster.open = undefined;
        app.muster.said = undefined;
        app.muster.view = undefined;
      }
      break;
    case 'muster-shut':
      if (app.muster && data.who) app.muster.said = shutWords(callingsOf()?.[data.who]?.raceId, data.id);
      break;
    case 'muster-turn': {
      const p = app.muster?.open ? companyView().editor?.board.stage : undefined;
      if (app.muster && p && (data.id === '1' || data.id === '-1')) app.muster.view = turnView(p, app.muster.view ?? 'front', data.id === '1' ? 1 : -1);
      break;
    }
    case 'muster-tier':
      if (app.muster && (data.id === 't1' || data.id === 't2' || data.id === 't3')) app.muster.tier = data.id;
      break;
    case 'muster-starter': {
      const who = data.who ?? '';
      const p = activeProfile();
      const starter = starterOf(gameData, who);
      if (!app.muster || musterLocked() || !starter) break;
      delete app.muster.draft[who];
      if (sharedPick()) {
        rememberSeatCalling(gameData, who, starter);
        break;
      }
      if (!p) break;
      writeProfile(slots().active, { ...p, callings: { ...(callingsOf() ?? {}), [who]: starter }, updated: Date.now() });
      break;
    }
    case 'muster-race':
    case 'muster-class':
    case 'muster-spec':
    case 'muster-gender':
    case 'muster-trait': {
      const who = data.who ?? '';
      const id = data.id ?? '';
      if (!app.muster || musterLocked() || !roster.some((c) => c.chooses && c.templateId === who)) break;
      const d = musterEdit(who);
      app.muster.said = undefined;
      if (action === 'muster-race' && gameData.races.some((r) => r.id === id)) {
        d.raceId = id;
        d.look = undefined;
        // A people who close the class in hand take up their first open kindred calling, and the board says so.
        const open = d.classId ? openClassFor(gameData.races.find((r) => r.id === id), gameData.classes, d.classId) : undefined;
        if (open && open !== d.classId) {
          app.muster.said = `${shutWords(id, d.classId) ?? ''} The choice moved to ${gameData.classes.find((c) => c.id === open)?.name ?? ''}.`;
          d.classId = open;
          d.specId = specsOf(gameData, open)[0]?.id;
        }
      } else if (action === 'muster-class' && shutWords(d.raceId, id)) {
        app.muster.said = shutWords(d.raceId, id);
      } else if (action === 'muster-class' && gameData.classes.some((c) => c.id === id && c.available) && d.classId !== id) {
        // A new class keeps the people and takes the first path the class offers.
        d.classId = id;
        d.specId = specsOf(gameData, id)[0]?.id;
        d.look = undefined;
      } else if (action === 'muster-gender' && (id === 'm' || id === 'f')) {
        d.gender = id;
      } else if (action === 'muster-spec' && d.classId && specsOf(gameData, d.classId).some((x) => x.id === id)) {
        d.specId = id;
      } else if (action === 'muster-trait' && companionTraits(gameData).some((t) => t.id === id)) {
        const have = d.traits ?? [];
        d.traits = have.includes(id) ? have.filter((t) => t !== id) : have.length < 2 ? [...have, id] : have;
      }
      commitMuster(who);
      break;
    }
    case 'muster-go': {
      if (!app.muster) break;
      const then = app.afterMuster;
      app.muster = undefined;
      app.afterMuster = undefined;
      app.screen = 'title';
      then?.();
      break;
    }
    case 'cr-cancel':
      app.screen = app.draft?.refit ? 'sheet' : 'title';
      app.draft = undefined;
      break;
    case 'mission': {
      const m = missions.find((x) => x.id === data.id);
      if (!m || !activeProfile() || loadBattle() || !missionOpen(activeProfile(), m)) break;
      // A mission elsewhere on the map is a march away.
      if (routeFor(m.id)) {
        app.march = m.id;
        app.screen = 'march';
      } else startMission(m.id, app.difficulty);
      break;
    }
    case 'dungeons':
      app.confirmAbandon = false;
      app.screen = 'dungeons';
      break;
    case 'dungeon-enter':
      if (data.id) startDungeon(data.id);
      break;
    case 'dungeon-next':
      enterRoom();
      break;
    case 'dungeon-abandon':
      if (app.confirmAbandon) {
        abandonDungeon();
        app.confirmAbandon = false;
      } else app.confirmAbandon = true;
      break;
    case 'dungeon-keep':
      app.confirmAbandon = false;
      break;
    case 'march-go': {
      const p = activeProfile();
      const route = app.march ? routeFor(app.march) : undefined;
      if (!p || !route || loadBattle() || app.screen !== 'march') break;
      writeProfile(slots().active, { ...p, travel: arrive(places, p.travel, route, data.how === 'portal'), updated: Date.now() });
      app.march = undefined;
      startMission(route.to.id, app.difficulty);
      break;
    }
    case 'slots':
      app.confirmDelete = undefined;
      app.screen = 'slots';
      break;
    case 'slot-play': {
      const i = Number(data.slot);
      if (slots().slots[i]) {
        setActive(i);
        app.screen = 'title';
      }
      break;
    }
    case 'slot-delete':
      app.confirmDelete = Number(data.slot);
      break;
    case 'slot-delete-no':
      app.confirmDelete = undefined;
      break;
    case 'slot-delete-yes': {
      const i = Number(data.slot);
      if (i === app.confirmDelete && i >= 0 && i < SLOT_COUNT) {
        writeProfile(i, null);
        const s = slots();
        if (!s.slots[s.active]) {
          const other = s.slots.findIndex((p) => p !== null);
          if (other >= 0) setActive(other);
        }
      }
      app.confirmDelete = undefined;
      break;
    }
    case 'slot-code': {
      const i = Number(data.slot);
      if (i >= 0 && i < SLOT_COUNT) {
        app.code = { slot: i, mode: slots().slots[i] ? 'export' : 'import' };
        app.screen = 'code';
      }
      break;
    }
    case 'code-copy': {
      const p = app.code ? slots().slots[app.code.slot] : undefined;
      if (p && app.code) {
        const text = encodeProfile(p);
        const done = (ok: boolean): void => {
          if (app.code) app.code.msg = ok ? 'Copied. Paste it into a message to yourself, or into the game on another device.' : 'Copy failed. Press and hold the code to select it, then copy.';
          render();
        };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
        else done(false);
      }
      break;
    }
    case 'code-load': {
      const field = document.getElementById('code-in');
      const raw = field instanceof HTMLTextAreaElement ? field.value : '';
      if (!app.code) break;
      const res = decodeProfile(gameData, missions.map((m) => m.id), raw);
      if (res.ok) {
        writeProfile(app.code.slot, { ...res.profile, updated: Date.now() });
        app.notice = `${res.profile.sheet.name} is loaded into slot ${app.code.slot + 1}.`;
        app.code = undefined;
        app.screen = 'slots';
      } else {
        app.code.msg = res.error;
        app.code.ok = false;
      }
      break;
    }
    case 'sheet':
      if (activeProfile()) app.screen = 'sheet';
      break;
    case 'talent': {
      const p = activeProfile();
      if (!p || loadBattle()) break;
      const tier = pendingTalents(gameData, p.sheet).find((t) => String(t.level) === data.level);
      if (tier?.options.some((o) => o.id === data.id) && data.level && data.id) {
        writeProfile(slots().active, { ...p, sheet: { ...p.sheet, talents: { ...p.sheet.talents, [data.level]: data.id } }, updated: Date.now() });
      }
      break;
    }
    case 'bond': {
      const p = activeProfile();
      if (!p || loadBattle() || !data.id) break;
      const choice = bondChoices(gameData, p.sheet).find((c) => c.id === data.id);
      if (!choice || !canBond(gameData, p.sheet, choice.id) || !holdsBond(p, choice)) break;
      const sheet: Sheet = { ...p.sheet, bond: choice.id };
      if (choice.kind === 'first') delete sheet.bond;
      writeProfile(slots().active, { ...p, sheet, updated: Date.now() });
      break;
    }
    case 'reset-talents': {
      const p = activeProfile();
      if (!p || loadBattle()) break;
      // Class talents stay. The specialisation and its talents go, and gear returns to the class limits.
      const keep = new Set((classOf(gameData, p.sheet).talents ?? []).map((t) => String(t.level)));
      const sheet: Sheet = { ...p.sheet, talents: data.all === 'yes' ? {} : Object.fromEntries(Object.entries(p.sheet.talents).filter(([lvl]) => keep.has(lvl))) };
      if (data.all !== 'yes') delete sheet.specId;
      fitGear(gameData, sheet);
      writeProfile(slots().active, { ...p, sheet, updated: Date.now() });
      break;
    }
    case 'spec': {
      const p = activeProfile();
      if (!p || loadBattle() || !needsSpec(gameData, p.sheet)) break;
      const spec = classOf(gameData, p.sheet).specs?.find((x) => x.id === data.id && x.available);
      if (!spec) break;
      const sheet = takeSpec(gameData, p.sheet, spec.id);
      writeProfile(slots().active, { ...p, sheet, updated: Date.now() });
      break;
    }
    case 'refit': {
      const p = activeProfile();
      if (!p || loadBattle()) break;
      app.draft = refitDraft(slots().active, p.sheet);
      app.screen = 'creator';
      break;
    }
    case 'continue':
      resumeBattle();
      break;
    case 'difficulty':
      if (data.value === 'easy' || data.value === 'normal' || data.value === 'hard') app.difficulty = data.value;
      break;
    case 'begin':
    case 'simulate': {
      const m = app.mission;
      if (!m || !validParty(baseContent, m, app.party)) break;
      if (!app.practice && m.choice && !app.choice) break;
      const p = activeProfile();
      if (p && !app.practice) writeProfile(slots().active, { ...p, party: [...app.party], seen: [...new Set([...(p.seen ?? []), 'opening', ...(app.mission?.book === 2 ? ['secondBook'] : [])])] });
      if (action === 'simulate') {
        simulate();
        break;
      }
      app.screen = 'battle';
      saveBattle();
      break;
    }
    case 'sim-debrief':
      if (app.simulated && app.game) app.screen = 'debrief';
      break;
    case 'tutorial':
      startTutorial();
      break;
    case 'campaign':
      app.screen = 'campaign';
      break;
    case 'spy-arm':
      if (app.game && spiesLeft() > 0) app.spying = !app.spying;
      break;
    case 'hall':
      app.screen = 'hall';
      break;
    case 'more':
      if (activeProfile()) app.screen = 'more';
      break;
    case 'post':
      app.post = app.post?.out ? { out: app.post.out } : {};
      app.screen = 'post';
      break;
    case 'post-open': {
      const field = document.getElementById('post-in');
      openPost(field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement ? field.value : '');
      break;
    }
    case 'post-copy': {
      const out = app.post?.out;
      if (!out) break;
      const what = data.what === 'code' ? 'code' : 'link';
      const text = what === 'code' ? out.code : linkFor(out.code);
      const done = (ok: boolean): void => {
        if (app.post) app.post.copied = ok ? `The ${what} is copied. Paste it into a message.` : 'Copy failed. Press and hold the text to select it, then copy.';
        render();
      };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
      else done(false);
      break;
    }
    case 'post-send': {
      const out = app.post?.out;
      if (out && typeof navigator.share === 'function') void navigator.share({ title: "Mark's Gambit", text: out.title, url: linkFor(out.code) }).catch(() => undefined);
      break;
    }
    case 'score-share':
      shareScore(app.lastScore);
      break;
    case 'hall-share': {
      const [seed, total, missionId] = (data.id ?? '').split('|');
      shareScore(allScores().find((x) => String(x.seed) === seed && String(x.total) === total && x.missionId === missionId && x.name === data.name));
      break;
    }
    case 'dispatch':
      app.screen = 'dispatch';
      break;
    case 'dispatch-start':
      startDispatch();
      break;
    case 'skirmish':
      startSkirmish();
      break;
    case 'hall-filter':
      if (data.id) app.hallFilter = data.id;
      break;
    case 'party-open':
      app.partyOpen = !app.partyOpen;
      break;
    case 'party-toggle': {
      const m = app.mission;
      const p = activeProfile();
      const c = marchRoster().find((x) => x.id === data.id);
      if (!m || !p || !c || app.practice || app.screen !== 'briefing' || !app.game) break;
      // From the mission's own places up to nine beside the commander. The field is drawn again for each party that may march.
      const room = partyRoom(m);
      if (app.party.includes(c.templateId)) app.party = app.party.filter((t) => t !== c.templateId);
      else if (app.party.length < room.max) app.party = [...app.party, c.templateId];
      else break;
      if (validParty(baseContent, m, app.party)) buildGame(p.sheet, app.game.seed);
      break;
    }
    case 'choice-pick':
    case 'wager-toggle': {
      const m = app.mission;
      const p = activeProfile();
      if (!m || !p || app.practice || app.screen !== 'briefing' || !app.game) break;
      if (action === 'choice-pick') {
        if (!m.choice?.options.some((o) => o.id === data.id)) break;
        app.choice = data.id;
      } else {
        const offer = wagerFor(m);
        if (!offer) break;
        app.gambit = app.gambit ? undefined : offer.id;
      }
      if (validParty(baseContent, m, app.party)) buildGame(p.sheet, app.game.seed);
      break;
    }
    case 'spoils-take': {
      const p = activeProfile();
      if (p && data.id) writeProfile(slots().active, takeSpoils(gameData, p, data.id, Date.now()));
      break;
    }
    case 'kit-wear': {
      const p = activeProfile();
      const slot = KIT_SLOTS.find((k) => k === data.slot);
      if (!p || !slot || loadBattle()) break;
      const worn = p.sheet.kit?.[slot]?.id;
      writeProfile(slots().active, { ...p, sheet: wear(gameData, p.gear ?? {}, p.sheet, slot, worn === data.id ? undefined : data.id), updated: Date.now() });
      break;
    }
    case 'title-pick': {
      const p = activeProfile();
      if (p && data.id && p.titles.includes(data.id)) writeProfile(slots().active, { ...p, title: data.id });
      break;
    }
    case 'select-ability': {
      const sel = app.selectedId && app.game ? getUnit(app.game, app.selectedId) : undefined;
      if (!sel || !data.id) break;
      const ab = ability(content, sel, data.id);
      if (!ab || (sel.cooldowns[ab.id] ?? 0) > 0 || chargesLeft(sel, ab) <= 0) break;
      app.abilityChoice.set(sel.id, ab.id);
      const order = app.orders.get(sel.id) ?? { unitId: sel.id, path: [] };
      pushHistory();
      app.aiming = ab.target === 'hex';
      if (ab.target === 'self') app.orders.set(sel.id, { unitId: sel.id, path: order.path, abilityId: ab.id, targetId: sel.id });
      else if (ab.target === 'hex' || ab.target === 'fallen-ally') app.orders.set(sel.id, { unitId: sel.id, path: order.path, abilityId: ab.id });
      else {
        const t = order.targetId && app.game ? getUnit(app.game, order.targetId) : undefined;
        const fits = t && ((ab.target === 'enemy' && t.side !== sel.side) || (ab.target === 'ally' && t.side === sel.side));
        app.orders.set(sel.id, fits ? { ...order, abilityId: ab.id } : { unitId: sel.id, path: order.path });
      }
      break;
    }
    case 'target-fallen': {
      const sel = app.selectedId && app.game ? getUnit(app.game, app.selectedId) : undefined;
      const ab = sel ? ability(content, sel, currentAbility(sel)) : undefined;
      if (!sel || !ab || !data.id) break;
      pushHistory();
      const order = app.orders.get(sel.id) ?? { unitId: sel.id, path: [] };
      app.orders.set(sel.id, { unitId: sel.id, path: order.path, abilityId: ab.id, targetId: data.id });
      break;
    }
    case 'hold':
      if (app.selectedId) {
        pushHistory();
        app.orders.delete(app.selectedId);
      }
      break;
    case 'undo': {
      const prev = app.history.pop();
      if (prev) app.orders = new Map(prev.map((o) => [o.unitId, o]));
      break;
    }
    case 'pick-unit': {
      const u = app.game && data.id ? getUnit(app.game, data.id) : undefined;
      if (!u || !isActive(u) || !commands(u)) break;
      app.aiming = false;
      app.selectedId = u.id;
      app.inspectId = u.id;
      break;
    }
    case 'deselect':
      app.selectedId = undefined;
      app.inspectId = undefined;
      break;
    case 'next-unit': {
      const game = app.game;
      if (!game) break;
      const mine = activeUnits(game, 'player').filter(commands);
      const idx = mine.findIndex((u) => u.id === app.selectedId);
      const next = mine[(idx + 1) % mine.length];
      app.selectedId = next?.id;
      app.inspectId = next?.id;
      break;
    }
    case 'clash-open': {
      const game = app.game;
      if (!game || app.duel || app.report) break;
      const foes = clashFoes(content, game);
      const foe = foes.find((f) => f.id === data.id) ?? foes[0];
      if (!foe) break;
      const hero = heroOf(game);
      // The bar opens on the first strike that is ready, so one press fights the first turn.
      const first = hero ? firstChoice(clashChoices(content, game, hero, foe)) : undefined;
      // The commander turns to the friend who most needs help, so a heal is ready to give.
      app.clash = { foeId: foe.id, slot: first?.ability.id ?? '', ...(hero ? { friendId: friendInNeed(content, game, hero).id } : {}) };
      app.selectedId = undefined;
      app.inspectId = undefined;
      app.aiming = false;
      app.spying = false;
      break;
    }
    case 'clash-leave':
      app.clash = undefined;
      break;
    case 'clash-target':
    case 'clash-cycle': {
      // Turning to another enemy within reach costs no turn. The last exchange stays on the page.
      const game = app.game;
      const c = app.clash;
      if (!game || !c || app.duel || game.outcome !== 'ongoing') break;
      const foes = clashFoes(content, game);
      const foe = action === 'clash-cycle' ? cycleFoe(foes, c.foeId, data.id === '-1' ? -1 : 1) : foes.find((f) => f.id === data.id);
      if (!foe || foe.id === c.foeId) break;
      c.foeId = foe.id;
      c.fresh = false;
      break;
    }
    case 'clash-friend':
    case 'clash-friend-cycle': {
      // Turning to a friend costs no turn either. Aid then goes to that friend.
      const game = app.game;
      const c = app.clash;
      if (!game || !c || app.duel || game.outcome !== 'ongoing') break;
      const friends = clashFriends(game);
      const friend = action === 'clash-friend-cycle' ? cycleFriend(friends, c.friendId ?? friends[0]?.id ?? '', data.id === '-1' ? -1 : 1) : friends.find((f) => f.id === data.id);
      if (!friend) break;
      c.friendId = friend.id;
      c.fresh = false;
      break;
    }
    case 'clash-slot':
      // The first press chooses a slot and shows what it does. A second press on the same slot uses it.
      if (app.clash && app.clash.slot !== (data.id ?? '')) {
        app.clash.slot = data.id ?? '';
        app.clash.reading = true;
        break;
      }
      handleAction('clash-pick', data);
      break;
    case 'clash-pick': {
      const game = app.game;
      const c = app.clash;
      const hero = game ? heroOf(game) : undefined;
      const foe = game && c ? getUnit(game, c.foeId) : undefined;
      if (!game || !c || !hero || !foe || app.duel || game.outcome !== 'ongoing' || !clashFoes(content, game).some((f) => f.id === foe.id)) break;
      // The choice is the commander's order. The turn is then sealed and resolved like any other.
      const friend = clashFriends(game).find((f) => f.id === c.friendId) ?? hero;
      const choice = clashChoices(content, game, hero, foe, friend).find((x) => x.ability.id === data.id);
      // An ability that is not ready fights no turn. Only the empty slot holds ground.
      if (data.id && !choice?.open) break;
      app.orders = new Map(clashOrders(content, game, clashOrder(hero, foe, choice, friend), [...app.orders.values()]).map((o) => [o.unitId, o]));
      seal();
      c.last = exchangeOf(lastEvents, hero.id, foe.id, choice?.aim === 'aid' ? friend.id : undefined);
      c.lastName = foe.name;
      c.lastFriend = friend.name;
      c.slot = data.id ?? '';
      c.reading = false;
      c.fresh = true;
      if (app.report) c.lines = app.report.lines;
      // While the battle goes on, the report is read inside the clash. The last report is read in full when the player steps out.
      if (app.game?.outcome === 'ongoing') app.report = undefined;
      break;
    }
    case 'seal':
      if (app.duel?.band) bandSeal();
      else if (app.duel?.post) postSeal();
      else if (app.duel) duelSeal();
      else seal();
      break;
    case 'close-report-top':
    case 'close-report': {
      app.report = undefined;
      const d = app.duel;
      if (d?.band && app.band) {
        // The report is read. The warband goes on to the field, the wait or the end.
        app.band.seen = app.band.game.l.length;
        bandPersist();
        bandRoute();
        if (app.bandOwes && (app.screen === 'battle' || app.screen === 'band-wait')) {
          app.bandStep = app.bandOwes === 'link' ? 'caught' : 'resolved';
          app.screen = 'band-wait';
        }
        app.bandOwes = false;
        break;
      }
      if (d?.post) {
        if (d.state.outcome !== 'ongoing') app.screen = 'duel-end';
        break;
      }
      if (d) {
        // The second player has read the turn. The device goes back to the first, or the duel is over.
        if (d.state.outcome !== 'ongoing') app.screen = 'duel-end';
        else if (d.turn === 1 && !d.sealed) {
          d.turn = 0;
          app.screen = 'handover';
        }
        break;
      }
      if (app.game && app.game.outcome !== 'ongoing') app.screen = 'debrief';
      break;
    }
    case 'duel-setup':
      openDuelSetup(app.duelSetup && data.keep ? app.duelSetup.mode : 'local');
      break;
    case 'post-new':
      openDuelSetup(data.kind === 'coop' ? 'coop' : 'duel');
      break;
    case 'post-mission':
      if (app.duelSetup?.mode === 'coop' && !app.duelSetup.join && missions.some((m) => m.id === data.id)) app.duelSetup.missionId = data.id;
      break;
    case 'post-result':
      sendPost();
      break;
    case 'band-new':
      openBandSetup();
      break;
    case 'band-n': {
      const s = app.bandSetup;
      const n = Number(data.value);
      if (s && !s.join && n >= WARBAND_MIN && n <= WARBAND_MAX) {
        s.n = n;
        if (s.mate && warbandMates(n, 0) === 0) s.mate = undefined;
      }
      break;
    }
    case 'band-mission':
      if (app.bandSetup && !app.bandSetup.join && missions.some((m) => m.id === data.id)) app.bandSetup.missionId = data.id ?? '';
      break;
    case 'band-hero':
      if (app.bandSetup && data.id) {
        app.bandSetup.hero = data.id;
        app.bandSetup.msg = undefined;
        if (data.id.startsWith(CAST)) app.bandSetup.saved = false;
        // A companion cannot come along beside the player who sits as them.
        const mine = bandMyName()?.toLowerCase();
        if (app.bandSetup.mate && (baseContent.templates[app.bandSetup.mate]?.name ?? '').toLowerCase() === mine) app.bandSetup.mate = undefined;
      }
      break;
    case 'band-saved':
      if (app.bandSetup) app.bandSetup.saved = !app.bandSetup.saved;
      break;
    case 'band-keep': {
      // The seat's starter becomes a saved commander on this device, or the one saved already steps forward. Either way he takes the seat.
      const s = app.bandSetup;
      const sheet = data.id ? starterCommander(gameData, data.id) : undefined;
      if (!s || !sheet || !data.id) break;
      const held = keptSlot(data.id);
      const slot = held >= 0 ? held : firstEmptySlot();
      if (slot < 0) {
        s.msg = `All three save slots are in use. Delete one on the main menu to keep ${sheet.name}.`;
        break;
      }
      if (held >= 0) setActive(held);
      else writeProfile(slot, newProfile(sheet, Date.now()));
      s.hero = `${CAST}${data.id}`;
      s.saved = false;
      s.msg = undefined;
      // The host offers the missions its own commander has opened. A new commander has opened the first alone.
      const held2 = missions.find((m) => m.id === s.missionId);
      if (!s.join && held2 && held2.order !== 1 && !missionOpen(activeProfile(), held2)) s.missionId = missions.find((m) => m.order === 1)?.id ?? s.missionId;
      break;
    }
    case 'band-build':
      // The same creator board as a first run. The commander it makes takes the seat.
      if (app.bandSetup) quickStart(firstEmptySlot(), true);
      break;
    case 'band-calling':
      if (sharedPick() && !musterLocked() && roster.some((c) => c.chooses && c.templateId === data.id)) app.muster = { draft: {}, open: data.id, tier: 't1', opening: true };
      break;
    case 'band-mate': {
      const s = app.bandSetup;
      if (s && data.id && fieldRoster().some((c) => c.templateId === data.id)) s.mate = s.mate === data.id ? undefined : data.id;
      break;
    }
    case 'band-seat':
      if (app.bandSetup?.join && app.bandSetup.join.game.pl[Number(data.seat)] === null) {
        app.bandSetup.join.seat = Number(data.seat);
        app.bandSetup.mate = undefined;
      }
      break;
    case 'band-go':
      bandGo();
      break;
    case 'band-share':
      app.bandNote = undefined;
      bandOut();
      app.bandStep = 'share';
      app.screen = 'band-wait';
      break;
    case 'band-on':
      app.bandStep = undefined;
      bandRoute();
      break;
    case 'band-resume': {
      const rec = data.id ? bandRecs()[data.id] : app.band;
      if (!rec) break;
      app.band = rec;
      app.bandStep = undefined;
      app.bandNote = undefined;
      bandRoute();
      break;
    }
    case 'duel-level':
      if (app.duelSetup && ['1', '10', '20'].includes(data.value ?? '')) app.duelSetup.level = Number(data.value);
      break;
    case 'duel-hero':
    case 'duel-mate': {
      const setup = app.duelSetup;
      const i = data.p === '1' ? 1 : 0;
      if (!setup || !data.id) break;
      if (action === 'duel-hero') {
        setup.heroes[i] = data.id;
        // A commander does not also march in their own party.
        if (data.id.startsWith(CAST)) setup.parties[i] = setup.parties[i].filter((t) => t !== data.id!.slice(CAST.length));
        // A saved commander who is one of the family's seats does not march beside that seat either.
        const own = data.id.startsWith(SLOT) ? slots().slots[Number(data.id.slice(SLOT.length))]?.sheet : undefined;
        if (own) setup.parties[i] = setup.parties[i].filter((t) => t !== seatOfCommander(gameData, own));
      } else if (setup.heroes[i] === `${CAST}${data.id}` || seatOfCommander(gameData, slots().slots[Number(setup.heroes[i].slice(SLOT.length))]?.sheet ?? { name: '', raceId: '', classId: '' }) === data.id) break;
      else if (setup.parties[i].includes(data.id)) setup.parties[i] = setup.parties[i].filter((t) => t !== data.id);
      else if (setupSize() === 1 && fieldRoster().some((c) => c.templateId === data.id)) setup.parties[i] = [data.id];
      else if (setup.parties[i].length < setupSize() && fieldRoster().some((c) => c.templateId === data.id)) setup.parties[i] = [...setup.parties[i], data.id];
      break;
    }
    case 'duel-start':
      if (app.duelSetup && app.duelSetup.mode !== 'local') startPost();
      else startDuel();
      break;
    case 'duel-ready': {
      const d = app.duel;
      if (!d) break;
      app.game = d.turn === 0 ? d.state : flipState(d.state);
      app.report = d.reports[d.turn];
      d.reports[d.turn] = undefined;
      app.screen = 'battle';
      break;
    }
    case 'tier-seen':
      if (app.xp) app.tierSeen = tierForLevel(app.xp.after);
      break;
    case 'dismiss-hint':
      app.hintTurnDismissed = app.game?.turn ?? 0;
      break;
    case 'toggle-threat':
      app.settings.showThreat = !app.settings.showThreat;
      store(STORE.settings, app.settings);
      break;
    case 'menu':
      saveBattle();
      app.duel = undefined;
      app.band = undefined;
      app.bandSetup = undefined;
      app.bandStep = undefined;
      app.bandNote = undefined;
      app.practice = false;
      app.dispatch = undefined;
      app.screen = 'title';
      break;
    case 'retry':
      if (app.practice) startTutorial();
      else if (app.dispatch) startDispatch();
      else if (app.mission && isDungeon(app.mission.id)) app.screen = 'dungeons';
      else if (app.mission) startMission(app.mission.id, app.difficulty);
      break;
    case 'settings':
      app.screen = 'settings';
      break;
    case 'toggle-setting': {
      const k = data.key as keyof Settings | undefined;
      if (k && k in app.settings) {
        app.settings[k] = !app.settings[k];
        store(STORE.settings, app.settings);
      }
      break;
    }
    case 'title':
      app.notice = undefined;
      app.practice = false;
      app.dispatch = undefined;
      app.screen = 'title';
      break;
    case 'letter': {
      const p = activeProfile();
      if (p && !p.letterSeen) writeProfile(slots().active, { ...p, letterSeen: true });
      app.screen = 'letter';
      break;
    }
    default:
      if (action.startsWith('cr-') && app.draft && creatorAction(app.draft, action, data)) finishCreator();
  }
}

/** The places on the travel map, one for each campaign mission. */
const places = placesOf(missions);

/** The road from camp to a mission's place. Undefined when the company is already there. */
function routeFor(missionId: string): Route | undefined {
  const p = activeProfile();
  return p ? routeTo(gameData, places, p.sheet, p.travel, missionId) : undefined;
}

/** What the Chronicler says of a road: a portal if one is open, else the march on a mount or on foot. */
function marchLine(route: Route, n: number): string {
  const pool = route.portal ? chronicler.travel.portal : route.mount ? chronicler.travel.mounted : chronicler.travel.foot;
  return fill(pick(pool, n), { ...chroniclerVars(), place: route.to.name, leagues: String(route.leagues), days: String(route.days), foot: String(route.footDays), mount: route.mount?.name ?? '' });
}

/** A mission opens once the one before it is won. */
function missionOpen(p: Profile | undefined, m: MissionData): boolean {
  const idx = missions.findIndex((x) => x.id === m.id);
  const prev = missions[idx - 1];
  return idx === 0 || (!!p && !!prev && !!p.wins[prev.id]);
}

/* ---------- views ---------- */

/** What was drawn last: the screen, and whether it was the clash. A redraw of the same view keeps the scroll. */
let drawnView = '';

/**
 * Scroll after a draw. A new screen opens at its top. A pick in the clash puts the scene and the
 * result of the exchange in view together. A redraw of the same view leaves the page alone.
 */
function settleScroll(changed: boolean, picked: boolean): void {
  if (changed) {
    window.scrollTo(0, 0);
    return;
  }
  if (!picked) return;
  const scene = root.querySelector<HTMLElement>('.clash-scene');
  const log = root.querySelector<HTMLElement>('.clash-log');
  if (!scene) return;
  const top = scene.getBoundingClientRect().top + window.scrollY;
  const bottom = (log ?? scene).getBoundingClientRect().bottom + window.scrollY;
  // Show the log's foot if it will fit, but never push the top of the scene out of view.
  const want = Math.min(Math.max(0, bottom + 8 - window.innerHeight), Math.max(0, top - 6));
  window.scrollTo(0, want);
}

/** The visit log hears once when a battle begins and once when it ends. */
function noteBattle(): void {
  if (!visitsOn(app.settings.shareVisits)) return;
  const d = app.duel;
  const state = d?.state ?? app.game;
  const mission = app.mission;
  if (!state || !mission) return;
  const p = activeProfile();
  const together = !!d;
  const seat = app.band ? app.band.game.pl[app.band.seat] : undefined;
  const name = seat?.n ?? p?.sheet.name;
  const level = seat ? levelOf(seat.sh) : p ? levelOf(p.sheet) : undefined;
  const mode: VisitMode = together ? 'together' : app.practice ? 'drill' : app.dispatch ? 'weekly' : isDungeon(mission.id) ? 'dungeon' : isSkirmish(mission.id) ? 'skirmish' : 'campaign';
  const id = `${mode}:${mission.id}:${state.seed}`;
  const info = { name, level, mode, mission: mode === 'drill' ? undefined : mission.id };
  sendVisit(true, 'battle', info, `battle:${id}`);
  if (state.outcome !== 'ongoing') sendVisit(true, state.outcome === 'victory' ? 'won' : 'lost', info, `end:${id}`);
}

/** The private visits page: a key, and the log it opens. */
function startVisitsPage(): void {
  const title = (id: string): string | undefined => findMission(id)?.title;
  const page: { key: string; rows?: VisitLine[] | undefined; error?: string | undefined; busy?: boolean } = { key: savedKey() };
  const me = deviceId();
  const show = (): void => {
    root.innerHTML = viewVisits({ ...page, me }, title);
  };
  const read = async (): Promise<void> => {
    if (!page.key) return show();
    page.busy = true;
    page.error = undefined;
    show();
    const got = await readVisits(page.key);
    page.busy = false;
    if (got.ok) {
      page.rows = got.rows;
      keepKey(page.key);
    } else {
      page.rows = undefined;
      page.error = got.error;
    }
    show();
  };
  root.addEventListener('submit', (e) => {
    const form = (e.target as HTMLElement).closest('form[data-visits-form]');
    if (!form) return;
    e.preventDefault();
    page.key = String(new FormData(form as HTMLFormElement).get('key') ?? '').trim();
    void read();
  });
  root.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement).closest('[data-visits-forget]')) return;
    forgetKey();
    page.key = '';
    page.rows = undefined;
    page.error = undefined;
    show();
  });
  void read();
}

function render(): void {
  noteBattle();
  document.documentElement.classList.toggle('reduce-motion', app.settings.reducedMotion);
  if (app.screen !== 'battle') app.clash = undefined;
  const picked = app.clash?.fresh === true;
  let html = '';
  switch (app.screen) {
    case 'dedication':
      html = viewDedication();
      break;
    case 'title':
      html = viewTitle();
      break;
    case 'settings':
      html = viewSettings();
      break;
    case 'slots':
      html = viewSlots();
      break;
    case 'creator':
      html = app.draft ? viewCreator(app.draft) : viewTitle();
      break;
    case 'pick': {
      const f = figureOf(app.pick?.look) ?? figureList()[0];
      html =
        app.pick && f
          ? viewSelect({
              step: app.pick.step ?? 'who',
              view: app.pick.view ?? 'front',
              back: app.pick.band ? 'pick-quit' : 'title',
              said: app.pick.said,
              name: app.pick.name,
              look: f.look,
              raceId: app.pick.raceId ?? f.raceId,
              specId: app.pick.specId,
              gender: app.pick.gender ?? shownGender({ raceId: app.pick.raceId ?? f.raceId, classId: f.classId, look: (app.pick.raceId ?? f.raceId) === f.raceId ? f.look : undefined }),
              tier: app.pick.tier ?? 't1',
              note: chronNote(`<p>${esc(say('pick'))}</p>${typeof personal.chroniclerNote === 'string' && personal.chroniclerNote ? `<p class="card-note muted">${esc(personal.chroniclerNote)}</p>` : ''}`),
            })
          : viewTitle();
      break;
    }
    case 'muster':
      html = activeProfile() && app.muster ? viewCompany(companyView()) : viewTitle();
      break;
    case 'sheet':
      html = viewSheet();
      break;
    case 'code':
      html = viewCode();
      break;
    case 'briefing':
      html = viewBriefing();
      break;
    case 'battle':
      html = app.clash ? viewClashScreen() : viewBattle();
      break;
    case 'simulated':
      html = viewSimulated();
      break;
    case 'duel-setup':
      html = viewDuelSetup();
      break;
    case 'handover':
      html = viewHandover();
      break;
    case 'duel-end':
      payCoop();
      html = viewDuelEnd();
      break;
    case 'band-setup':
      html = viewBandScreen();
      break;
    case 'band-muster':
    case 'band-wait':
      html = viewBandStatus();
      break;
    case 'debrief':
      html = viewDebrief();
      break;
    case 'letter':
      html = viewLetter();
      break;
    case 'hall':
      html = viewHall(allScores(), app.hallFilter, RULES_VERSION);
      break;
    case 'dungeons':
      html = viewDungeons();
      break;
    case 'march': {
      const route = app.march ? routeFor(app.march) : undefined;
      const p = activeProfile();
      html = route && p ? viewMarch(route, marchLine(route, travelOf(places, p.travel).days), canPortal(p.sheet)) : viewCampaign(p, (m) => missionOpen(p, m), !!loadBattle(), travelOf(places, p?.travel), places, (m) => routeFor(m.id));
      break;
    }
    case 'post':
      html = viewPost();
      break;
    case 'more':
      html = activeProfile() ? viewMore({ battleInHand: !!loadBattle() }) : viewTitle();
      break;
    case 'dispatch':
      html = viewDispatch();
      break;
    case 'campaign':
      html = viewCampaign(activeProfile(), (m) => missionOpen(activeProfile(), m), !!loadBattle(), travelOf(places, activeProfile()?.travel), places, (m) => routeFor(m.id));
      break;
  }
  // A redesigned screen runs edge to edge and brings its own margins.
  root.classList.toggle('mg-app', /^\s*<section class="mg-screen/.test(html));
  // A rail or a sheet keeps its own scroll through a redraw of the same view.
  const kept = new Map<string, [number, number]>();
  for (const el of root.querySelectorAll<HTMLElement>('[data-keep]')) kept.set(el.dataset.keep ?? '', [el.scrollLeft, el.scrollTop]);
  root.innerHTML = html;
  const view = app.clash ? `${app.screen}:clash` : app.screen === 'pick' ? `pick:${app.pick?.step ?? 'who'}` : app.screen;
  if (view === drawnView) {
    for (const el of root.querySelectorAll<HTMLElement>('[data-keep]')) {
      const at = kept.get(el.dataset.keep ?? '');
      if (at) el.scrollTo(at[0], at[1]);
    }
  }
  // The sheet slides up on the draw that opens it, and not again. Its rails open on what is picked.
  if (app.muster?.opening) {
    for (const on of root.querySelectorAll<HTMLElement>('.mg-company-sheet .mg-rail .is-on')) {
      const rail = on.parentElement;
      if (rail) rail.scrollLeft = on.offsetLeft - rail.offsetLeft - (rail.clientWidth - on.clientWidth) / 2;
    }
  }
  if (app.muster) app.muster.opening = false;
  settleScroll(view !== drawnView, picked);
  drawnView = view;
  // A duel or co-op turn sealed while a live room is open goes to the other player now.
  onlineOffer(app.post?.out?.code);
}

function missingMarker(what: string): string {
  return `<p class="missing" role="note">[Waiting for Matt: ${esc(what)}]</p>`;
}

function crest(): string {
  const b = banner();
  return badge(b.colour, b.crest);
}

function viewDedication(): string {
  const text: unknown = personal.dedication;
  return `<section class="screen"><div class="dispatch">
    <p class="chapter">A dedication</p>
    <h1>For ${esc(DEFAULT_NAME)}</h1>
    ${typeof text === 'string' && text.trim() ? text.split('\n').map((p) => `<p>${esc(p)}</p>`).join('') : missingMarker('the dedication text')}
    <p class="speaker">From ${esc(personal.from)}</p>
    <button class="primary" data-action="dismiss-dedication">Continue</button>
  </div></section>`;
}

/** What a difficulty does to the score. The multipliers are the ones score.ts uses. */
const DIFFICULTY_LINE: Record<Difficulty, string> = {
  easy: `Easy multiplies your score by ${DIFFICULTY_MULTIPLIER.easy}.`,
  normal: `Normal multiplies your score by ${DIFFICULTY_MULTIPLIER.normal}.`,
  hard: `Hard multiplies your score by ${DIFFICULTY_MULTIPLIER.hard}.`,
};

function difficultyRow(left = false): string {
  const diffBtn = (d: Difficulty, label: string): string => `<button class="small" data-action="difficulty" data-value="${d}" aria-pressed="${app.difficulty === d}">${label}</button>`;
  return `<div><p class="muted" style="margin:6px 0">Difficulty</p><div class="row"${left ? '' : ' style="justify-content:center"'}>${diffBtn('easy', 'Easy')}${diffBtn('normal', 'Normal')}${diffBtn('hard', 'Hard')}</div></div>`;
}

function viewTitle(): string {
  const p = activeProfile();
  const unfinished = bandGames().filter((g) => !g.done);
  const v: HomeView = {
    art: titleArt(),
    dedication: `For ${DEFAULT_NAME}, from ${personal.from}`,
    waiting: unfinished[0] ? { id: unfinished[0].id, title: unfinished[0].title, others: unfinished.length - 1 } : undefined,
  };
  // Nobody is chosen before the player chooses: no ready commander stands on the title.
  if (!p) return viewHome(v);
  const save = loadBattle();
  const pending = save ? [] : pendingTalents(gameData, p.sheet);
  const mission = missions.find((m) => !p.wins[m.id]);
  // One main button: the battle in hand, then a choice the sheet is owed, then the next mission, then the map.
  const next = save
    ? { action: 'continue', title: 'Continue battle', sub: findMission(save.missionId)?.title ?? '' }
    : needsSpec(gameData, p.sheet)
      ? { action: 'sheet', title: 'Choose your specialisation', sub: 'Level 10: three paths are open' }
      : pending.length
        ? { action: 'sheet', title: 'Choose a new talent', sub: "It waits on your commander's sheet" }
        : mission
          ? { action: 'mission', id: mission.id, title: `Mission ${mission.order}`, sub: mission.title }
          : { action: 'campaign', title: 'Campaign map', sub: 'Every mission is won' };
  const path = p.sheet.specId ? undefined : declaredSpec(gameData, p.sheet);
  v.commander = {
    picture: heroPicture(p.sheet),
    name: styled(p),
    classId: p.sheet.classId,
    calling: `${calling(p.sheet)}, level ${levelOf(p.sheet)}`,
    path: path ? `${path.name} path from level 10` : '',
    next,
    battleInHand: !!save,
    letter: campaignDone(p) ? `Your letter from ${personal.from}` : undefined,
  };
  return viewHome(v);
}

function viewSlots(): string {
  const s = slots();
  const cards = s.slots
    .map((p, i) => {
      if (!p) {
        return `<div class="panel slot"><h3>Slot ${i + 1}: empty</h3>
          <div class="row"><button class="small" data-action="quick-start" data-slot="${i}">Choose a commander</button><button class="small" data-action="create" data-slot="${i}">Build one step by step</button><button class="small ghost" data-action="slot-code" data-slot="${i}">Enter a save code</button></div></div>`;
      }
      const b = bannerOf(p.sheet);
      const won = Object.keys(p.wins).length;
      const confirm = app.confirmDelete === i;
      return `<div class="panel slot ${i === s.active ? 'active' : ''}">
        <div class="slot-head">${pictureCard(heroPicture(p.sheet), { name: p.sheet.name, classId: p.sheet.classId, cls: 'crop', caption: '' }) || badge(b.colour, b.crest, 'crest small-crest')}<div><h3>Slot ${i + 1}: ${esc(styled(p))}</h3><p class="muted" style="margin:0">${esc(calling(p.sheet))}, level ${levelOf(p.sheet)}. Missions won across both books: ${won} of ${missions.length}.${p.battle ? ' Battle in progress.' : ''}</p></div></div>
        ${
          confirm
            ? `<p class="warn-line" role="alert">Delete ${esc(p.sheet.name)} for good? This cannot be undone.</p><div class="row"><button class="small danger" data-action="slot-delete-yes" data-slot="${i}">Yes, delete</button><button class="small" data-action="slot-delete-no">Keep</button></div>`
            : `<div class="row"><button class="small ${i === s.active ? '' : 'primary'}" data-action="slot-play" data-slot="${i}">${i === s.active ? 'Playing now' : 'Play this commander'}</button><button class="small" data-action="slot-code" data-slot="${i}">Save code</button><button class="small ghost" data-action="slot-delete" data-slot="${i}">Delete</button></div>`
        }
      </div>`;
    })
    .join('');
  return `<section class="screen narrow"><h2>Save slots</h2>
    <p>Three commanders, side by side. The game saves after every turn. A save code moves a commander to another device.</p>
    ${app.notice ? `<p class="notice" role="status">${esc(app.notice)}</p>` : ''}
    <div class="stack">${cards}</div>
    <div class="row" style="margin-top:14px"><button class="primary" data-action="title">Back</button></div>
  </section>`;
}

function viewCode(): string {
  const c = app.code;
  if (!c) return viewSlots();
  const p = slots().slots[c.slot];
  const msg = c.msg ? `<p class="${c.ok === false ? 'warn-line' : 'notice'}" role="status">${esc(c.msg)}</p>` : '';
  if (c.mode === 'export' && p) {
    return `<section class="screen narrow"><h2>Save code for ${esc(p.sheet.name)}</h2>
      <p>This code holds the whole commander: sheet, level, titles and any battle in progress. Keep it somewhere safe, or enter it on another device.</p>
      <textarea class="code-box" readonly rows="6" aria-label="Save code">${esc(encodeProfile(p))}</textarea>
      ${msg}
      <div class="row"><button class="primary" data-action="code-copy">Copy the code</button><button data-action="slots">Back</button></div>
    </section>`;
  }
  return `<section class="screen narrow"><h2>Enter a save code</h2>
    <p>Paste a code from another device. It loads into slot ${c.slot + 1}.</p>
    <textarea id="code-in" class="code-box" rows="6" aria-label="Save code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="MG1."></textarea>
    ${msg}
    <div class="row"><button class="primary" data-action="code-load">Load the commander</button><button data-action="slots">Back</button></div>
  </section>`;
}

function viewSheet(): string {
  const p = activeProfile();
  if (!p) return viewTitle();
  const sheet = p.sheet;
  const d = derive(gameData, sheet);
  const level = d.level;
  const race = raceOf(gameData, sheet.raceId);
  const cls = classOf(gameData, sheet);
  const b = bannerOf(sheet);
  const locked = !!loadBattle();
  const into = sheet.xp - (level - 1) * XP_PER_LEVEL;
  const xpLine = level >= LEVEL_CAP ? 'Level 20. The highest rank.' : `Level ${level}. ${into} of ${XP_PER_LEVEL} experience towards level ${level + 1}.`;
  const stats = STAT_KEYS.map((k) => `<span>${esc(STAT_NAMES[k])} <strong>${d.stats[k]}</strong></span>`).join('');
  const traits = sheet.traits
    .map((id) => gameData.traits.find((t) => t.id === id))
    .map((t) => (t ? `<li><strong>${esc(t.name)}.</strong> ${esc(t.benefit.text)} ${esc(t.cost.text)}</li>` : ''))
    .join('');
  const bg = gameData.backgrounds.find((x) => x.id === sheet.backgroundId);
  const gearName = (id: string): string => [...gameData.gear.armour, ...gameData.gear.weapons, ...gameData.gear.offhands].find((g) => g.id === id)?.name ?? id;
  const optionCard = (action: string, attrs: string, name: string, desc: string, extra = ''): string =>
    `<button class="card" data-action="${action}" ${attrs} ${locked ? 'disabled' : ''}><span class="card-title">${esc(name)}</span><span class="card-body">${esc(desc)}${extra}</span></button>`;
  // A talent often grants an ability under a name of its own. The card says which, so the sheet below makes sense.
  const grantNote = (o: { name: string; grants?: { name: string }[] | undefined }): string => {
    const names = (o.grants ?? []).map((g) => g.name).filter((n) => n !== o.name);
    return names.length ? ` The ability is called ${names.join(' and ')}.` : '';
  };
  const tiers = talentTiers(gameData, sheet)
    .map((tier) => {
      const chosen = tier.options.find((o) => o.id === sheet.talents[String(tier.level)]);
      if (chosen) return `<li><strong>Level ${tier.level}: ${esc(chosen.name)}.</strong> ${esc(chosen.desc + grantNote(chosen))}</li>`;
      const summary = tier.options.length > 2 ? `one of ${tier.options.length} talents` : tier.options.map((o) => o.name).join(' or ');
      if (tier.level > level) return `<li class="muted">Level ${tier.level}: ${esc(summary)}. Not yet reached.</li>`;
      return `<li><strong>Level ${tier.level}: choose one.</strong><div class="cards">${openOptions(gameData, sheet, tier)
        .map((o) => optionCard('talent', `data-level="${tier.level}" data-id="${esc(o.id)}"`, o.name, o.desc + grantNote(o), o.mods ? ` <span class="muted">(${esc(modsText(o.mods))})</span>` : ''))
        .join('')}</div></li>`;
    })
    .join('');
  const spec = specOf(gameData, sheet);
  const choosing = needsSpec(gameData, sheet);
  const portrait = pictureCard(heroPicture(sheet), { name: sheet.name, classId: sheet.classId, cls: 'lg', eager: true });
  const specGear = (sp: NonNullable<typeof spec>): string => {
    const g = [sp.armour ? `Armour: ${sp.armour.join(', ')}.` : '', sp.weapons ? `Weapons: ${sp.weapons.map((w) => gearName(w).toLowerCase()).join(', ')}.` : '', sp.dualWield ? 'May carry two weapons.' : ''].filter(Boolean).join(' ');
    return g ? `<br><span class="muted">${esc(g)}</span>` : '';
  };
  const formNote =
    spec?.forms && race
      ? `<li class="muted">Forms of the ${esc(race.name)}: ${race.forms.map((f, i) => `${esc(f)} at level ${FORM_LEVELS[i]}${race.formIds?.[i] ? '' : ' (coming in the next expansion)'}`).join(', ')}.</li>`
      : '';
  const specs = spec
    ? `<li><strong>${esc(spec.name)}.</strong> ${esc(spec.blurb)}</li>${formNote}${(spec.abilities ?? []).map((a) => `<li class="${a.level > level ? 'muted' : ''}"><strong>Level ${a.level}: ${esc(a.ability.name)}.</strong> ${esc(a.ability.desc)}${a.level > level ? ' Not yet reached.' : ''}</li>`).join('')}`
    : choosing
      ? `<li><strong>Choose one.</strong> The choice is free to change between missions.<div class="cards">${(cls.specs ?? [])
          .filter((sp) => sp.available)
          .map((sp) => optionCard('spec', `data-id="${esc(sp.id)}"`, sp.name, sp.blurb, specGear(sp)))
          .join('')}</div></li>`
      : (cls.specs ?? []).map((sp) => `<li class="muted"><strong>${esc(sp.name)}.</strong> ${esc(sp.blurb)}${sp.available ? '' : ' <span class="pill">Coming in the next expansion</span>'}</li>`).join('');
  return `<section class="screen narrow">
    <div class="slot-head">${badge(b.colour, b.crest, 'crest small-crest')}<div><h2 style="margin:0">${esc(styled(p))}</h2><p class="muted" style="margin:0">${esc(calling(sheet))}${pathLine(sheet) ? `. ${esc(pathLine(sheet))}` : ''}</p></div></div>
    <div class="sheet-top"><div class="hero-art">${portrait}${inHand(sheet.weapon, sheet.offhand)}</div><div>
    <p>${esc(xpLine)}</p>
    ${sheet.name === DEFAULT_NAME && typeof personal.playerNote === 'string' && personal.playerNote ? `<p class="card-note"><em>The Chronicler: ${esc(personal.playerNote)}</em></p>` : ''}
    <div class="xpbar" role="img" aria-label="${esc(xpLine)}"><span style="width:${level >= LEVEL_CAP ? 100 : Math.round((100 * into) / XP_PER_LEVEL)}%"></span></div>
    ${locked ? `<p class="notice" role="status">A battle is in progress. Finish it before changing talents or gear.</p>` : ''}
    <div class="panel"><h3>Stats</h3><div class="stat-grid">${stats}</div></div>
    </div></div>
    ${sheetSummary(sheet)}
    ${choosing ? chronNote(`<p>${esc(say('specChoice'))}</p>`, 'figure') : ''}
    <div class="panel"><h3>Specialisation${spec ? '' : ' at level 10'}</h3><ul class="plain">${specs}</ul>
      ${spec ? `<div class="row"><button class="small" data-action="reset-talents" ${locked ? 'disabled' : ''}>Change specialisation (free)</button></div>` : ''}</div>
    ${p.spoils ? viewSpoils(p) : ''}
    ${viewCompanions(p, locked)}
    ${viewKit(p, locked)}
    ${viewStable(p)}
    <div class="panel"><h3>Talents</h3><ul class="plain">${tiers}</ul>
      <div class="row"><button class="small" data-action="reset-talents" data-all="yes" ${locked || !Object.keys(sheet.talents).length ? 'disabled' : ''}>Reset all talents (free)</button></div></div>
    <div class="panel"><h3>Who ${esc(sheet.name)} is</h3><ul class="plain">
      <li><strong>${esc(race?.name ?? '')}: ${esc(race?.trait.name ?? '')}.</strong> ${esc(race?.trait.desc ?? '')}</li>
      ${kinOf(race, sheet.classId) ? `<li><strong>Kindred calling: ${esc(race?.kin?.name ?? '')}.</strong> ${esc(race?.kin?.desc ?? '')}</li>` : ''}
      ${traits}
      <li><strong>Background: ${esc(bg?.name ?? '')}.</strong> ${esc(bg?.perk ?? '')}</li>
      <li><strong>Gear.</strong> ${esc(gearName(sheet.armour))}, ${esc(gearName(sheet.weapon).toLowerCase())}${sheet.offhand === 'none' ? '' : `, ${esc(gearName(sheet.offhand).toLowerCase())}`}.</li>
    </ul>
      ${
        p.titles.length
          ? `<p><strong>Titles.</strong> The one you choose joins your name on every turn report.</p><div class="row" role="group" aria-label="Title to show">${p.titles
              .map((t) => `<button class="small" data-action="title-pick" data-id="${esc(t)}" aria-pressed="${shownTitle(p) === t}">${esc(t)}</button>`)
              .join('')}</div>`
          : ''
      }
      <div class="row"><button class="small" data-action="refit" ${locked ? 'disabled' : ''}>Change gear and banner</button><button class="small" data-action="slot-code" data-slot="${slots().active}">Save code</button></div></div>
    <div class="row" style="margin-top:14px"><button class="primary" data-action="title">Back</button></div>
  </section>`;
}

/** The tier badge: name and rating, in the tier's colour. The words carry the meaning, not the colour. */
function tierBadge(tier: number): string {
  const t = gameData.loot.tiers[tier] ?? gameData.loot.tiers[0]!;
  return `<span class="tier" style="--tier:${esc(t.colour)}">${esc(t.name)} · rating ${t.rating}</span>`;
}

/** What a piece of gear does at a tier, in plain words. */
function gearEffects(id: string, tier: number, sayLevel = true): string {
  const item = gearOf(gameData, id);
  if (!item) return '';
  const parts = [modsText(tierMods(gameData.loot, item, tier)).replace('starts with a potion', 'starts each battle with a healing potion')];
  if (item.carry) parts.push(`carries ${item.carry} more healing potion${item.carry === 1 ? '' : 's'} into battle`);
  const text = parts.filter((x) => x).join(', ');
  const fights = item.abilities?.length ? ` In battle: ${item.abilities.map((a) => a.name).join(' and ')}.` : '';
  const needs = item.minLevel && sayLevel ? ` Needs a rider of level ${item.minLevel}.` : '';
  return `${text ? `${text[0]!.toUpperCase()}${text.slice(1)}.` : ''}${fights}${needs}`.trim();
}

function gearLine(id: string, tier: number): string {
  const item = gearOf(gameData, id);
  if (!item) return '';
  return `${tierBadge(tier)} <strong>${esc(item.name)}</strong> <span class="gear-kind">(${esc(KIT_NAMES[item.kind].toLowerCase())})</span><br>${esc(gearEffects(id, tier))}`;
}

const COMPARE_WORDS: Record<ReturnType<typeof compare>, string> = { new: 'New to you.', better: 'Better than the one you hold.', same: 'You hold one the same.', worse: 'You hold a finer one.' };

/** The choice of three a win offers. It waits on the profile until one piece is taken. */
function viewSpoils(p: Profile | undefined): string {
  if (!p?.spoils?.options.length) return '';
  const owned = p.gear ?? {};
  return `<section class="mg-card mg-debrief-card choice spoils"><h2 class="mg-label">Choose one to keep</h2>
    <div class="choice-options">${p.spoils.options
      .map((o) => {
        const item = gearOf(gameData, o.id);
        const status = compare(owned, o.id, o.tier);
        return item
          ? `<button class="mg-option choice-option" data-action="spoils-take" data-id="${esc(o.id)}"><span class="mg-radio"></span><span class="mg-option-main"><span>${gearLine(o.id, o.tier)}</span><span><em>${esc(item.desc)}</em></span><span>${esc(COMPARE_WORDS[status])}</span></span></button>`
          : '';
      })
      .join('')}</div>
    <p class="mg-small">Only the best tier of each piece is kept. Higher tiers carry a higher rating and stronger numbers.</p>
  </section>`;
}

/** How each member of a delve stands: a share of full HP, or down. The hero comes first. */
function partyState(run: Run): string[] {
  const names = [heroName(), ...(run.party ?? []).map((t) => baseContent.templates[t]?.name ?? t)];
  return run.hp.map((share, i) => `${names[i] ?? `Companion ${i}`}: ${share <= 0 ? 'down' : `${Math.max(1, Math.round(share * 100))}% HP`}${share > 0 && run.items?.[i]?.length ? `, ${run.items[i]!.length} in the pack` : ''}`);
}

/** The party as the last room left it, in place of the party choice. */
function viewCarried(run: Run): string {
  return `<h3>The company as it stands</h3>
    <ul>${partyState(run).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
}

/** After a dungeon room: the way on, the clear or the end of the delve. */
function viewDelveEnd(): string {
  const d = app.delve;
  const def = d ? dungeons.find((x) => x.id === d.dungeonId) : undefined;
  if (!d || !def) return '';
  const run = activeProfile()?.dungeon;
  const n = (app.game?.seed ?? 0) + d.room;
  const say2 = (pool: readonly string[], pose: ChroniclerPose = 'head-wry'): string => chronNote(`<p>${esc(fill(pick(pool, n), { ...chroniclerVars(), dungeon: def.name, room: String(d.room + 1) }))}</p>`, pose);
  if (d.lost) return `${say2(chronicler.dungeon.lost, 'head-stern')}<p><strong>The delve is over.</strong> ${esc(def.name)} is lost at room ${d.room + 1} of ${ROOM_COUNT}. A new delve starts at the first door.</p>`;
  if (d.cleared !== undefined) return `${say2(chronicler.dungeon.cleared)}<p><strong>${esc(def.name)} is cleared.</strong> Score for the four rooms: ${d.cleared}.</p>`;
  if (!run) return '';
  return `${say2(chronicler.dungeon.deeper)}<p><strong>Room ${d.room + 1} of ${ROOM_COUNT} is cleared.</strong> The company goes on as it stands.</p>
    <ul>${partyState(run).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    <div class="row"><button class="primary" data-action="dungeon-next">Go deeper: room ${run.room + 1} of ${ROOM_COUNT}</button></div>`;
}

/** The dungeons: what each one is, the level it asks, the best clear and any delve in progress. */
function viewDungeons(): string {
  const p = activeProfile();
  if (!p) return viewTitle();
  const run = p.dungeon;
  const busy = !!loadBattle();
  const level = levelOf(p.sheet);
  const here = run ? dungeons.find((d) => d.id === run.id) : undefined;
  const progress =
    run && here
      ? `<div class="panel delve"><h3>A delve in progress: ${esc(here.name)}</h3>
          <p>Room ${run.room + 1} of ${ROOM_COUNT} is next, on ${esc(run.difficulty)}.${run.hp.length ? '' : ' The company is fresh.'}</p>
          ${run.hp.length ? `<ul class="plain">${partyState(run).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
          ${busy ? `<p class="notice" role="status">A battle is in progress. Continue it from the main menu.</p>` : ''}
          <div class="row">${
            app.confirmAbandon
              ? `<button data-action="dungeon-abandon">Yes, abandon the delve</button><button class="primary" data-action="dungeon-keep">No, keep it</button>`
              : `<button class="primary" data-action="dungeon-next" ${busy ? 'disabled' : ''}>Go on</button><button data-action="dungeon-abandon">Abandon the delve</button>`
          }</div></div>`
      : '';
  const cards = dungeons
    .map((d) => {
      const best = p.wins[clearKey(d.id)];
      const low = level < d.from;
      const place = placeArt(d.id);
      return `<div class="panel dungeon-card">${place ? `<img class="dungeon-art" src="${place.url}" alt="${esc(place.alt)}" width="1200" height="800" loading="lazy" decoding="async">` : ''}<h3>${esc(d.name)}${best ? ` <span class="pill">best ${best.best}</span>` : ''}</h3>
        <p>${esc(d.about)}</p>
        <p class="muted">Level ${d.from} and above. Three rooms, then ${esc(baseContent.templates[d.boss.templateId]?.name ?? 'the boss')}.${best ? ` Title: ${esc(d.honour)}.` : ''}</p>
        <div class="row"><button class="${run ? '' : 'primary'}" data-action="dungeon-enter" data-id="${esc(d.id)}" ${low || run || busy ? 'disabled' : ''}>${low ? `Needs level ${d.from}` : 'Enter'}</button></div></div>`;
    })
    .join('');
  return `<section class="screen narrow"><h2>Dungeons</h2>
    <p>A dungeon is three linked battles and then a boss. Nothing heals between rooms. You take a party of four to ten and command all of it.</p>
    ${chronNote(`<p>${esc(fill(pick(chronicler.dungeon.enter, level), chroniclerVars()))}</p>`)}
    <p class="muted">A boss strikes whoever holds the most threat. Damage builds threat and a taunt builds more. Each boss wipes all threat from time to time, and the tank must take its eye back.</p>
    ${!run && busy ? `<p class="notice" role="status">A battle is in progress. Finish it, or continue it from the main menu.</p>` : ''}
    ${progress}
    <div class="stack" style="margin-top:14px">${cards}</div>
    <p class="muted">The difficulty is set on the main menu and holds for the whole delve: ${esc(run?.difficulty ?? app.difficulty)}.</p>
    <div class="row" style="margin-top:14px"><button data-action="title">Back</button></div>
  </section>`;
}

/** A companion the battle just won brought to the company: the painting, the calling and what is known of them. */
function viewJoined(): string {
  if (!app.joined?.length) return '';
  const level = levelOf(listenerSheet());
  return app.joined
    .map((id) => {
      const c = roster.find((x) => x.templateId === id);
      const name = baseContent.templates[id]?.name;
      if (!c || !name) return '';
      return `<div class="rare-mount joined">${pictureCard(companionPicture(c, name, level), { name, classId: c.classId, cls: 'sm', caption: name })}
        <div class="joined-words"><h3>${esc(name)} joins the company</h3>
        <p>${esc(c.calling)}${c.trait ? `, ${esc(c.trait)}` : ''}.${c.about ? ` ${esc(c.about)}` : ''}</p>
        <p>${esc(name)} can march in your party from the next battle on.</p></div></div>`;
    })
    .join('');
}

/** A rare mount earned by the battle just won, with the Chronicler's word on it. */
function viewRareEarned(): string {
  if (!app.rare?.length) return '';
  return app.rare
    .map((id, i) => {
      const item = gearOf(gameData, id);
      if (!item) return '';
      const line = fill(pick(chronicler.rareMount, (app.game?.seed ?? 0) + i), { ...chroniclerVars(), mount: item.name, level: String(item.minLevel ?? 1) });
      return `<div class="rare-mount">${mountPicture(id, 'wide')}<h3>A rare mount joins you: ${esc(item.name)}</h3>
        ${chronNote(`<p>${esc(line)}</p>`)}
        <p>${gearLine(id, RARE_TIER)}</p></div>`;
    })
    .join('');
}

/** A mount bred by one of the peoples, given because the commander has reached its level. */
function viewBred(): string {
  if (!app.bred?.length) return '';
  const riding = activeProfile()?.sheet.kit?.mount?.id;
  return app.bred
    .map((id) => {
      const item = gearOf(gameData, id);
      if (!item) return '';
      const people = gameData.races.find((r) => r.id === item.bredBy)?.name;
      const where = riding === id ? 'It is saddled and ready.' : 'It waits in your kit. Choose it on your sheet to ride it.';
      return `<div class="rare-mount bred">${mountPicture(id, 'thumb')}<div class="joined-words"><h3>A mount for level ${item.level ?? 1}: ${esc(item.name)}</h3>
        <p>${people ? `Bred by the ${esc(people)} people. ` : ''}${esc(item.desc)}</p>
        <p>${tierBadge(BRED_TIER)} ${esc(gearEffects(id, BRED_TIER, false))}</p><p>${where}</p></div></div>`;
    })
    .join('');
}

/** A wild beast must be tamed before it can be kept. Every other companion comes with the calling. */
function holdsBond(p: Profile, c: BondChoice): boolean {
  return c.kind !== 'wild' || !!p.beasts?.includes(c.id);
}

/** The companion panel on the sheet: the kennel of a tamer, or the demons a warlock may bind. */
function viewCompanions(p: Profile, locked: boolean): string {
  const choices = bondChoices(gameData, p.sheet);
  if (choices.length < 2) return '';
  const spec = specOf(gameData, p.sheet);
  const level = levelOf(p.sheet);
  const at = bondOf(gameData, p.sheet);
  const speaks = Object.values(p.sheet.talents).includes(DRAGON_TALENT);
  const rows = choices
    .map((c) => {
      const t = baseContent.templates[c.id];
      if (!t) return '';
      const held = holdsBond(p, c);
      const ready = held && canBond(gameData, p.sheet, c.id);
      const needs = [level < c.level ? `Needs level ${c.level}.` : '', c.dragon && !speaks ? 'Needs the Dragon-Speaker talent.' : '', held ? '' : `Not yet tamed. It runs wild on some skirmish fields and answers a tamer of level ${c.level}.`].filter(Boolean).join(' ');
      const status = c.id === at ? 'At your side.' : ready ? 'Ready.' : needs;
      const facts = `${t.maxHp} HP, moves ${t.move}. ${t.abilities.map((a) => a.name).join(', ')}.`;
      return `<li><strong>${esc(t.name)}.</strong> ${esc(t.title ?? '')}.<br><span class="gear-kind">${esc(facts)} ${esc(status)}</span>${
        ready && c.id !== at ? ` <button class="small" data-action="bond" data-id="${esc(c.id)}" ${locked ? 'disabled' : ''}>Keep at your side</button>` : ''
      }</li>`;
    })
    .join('');
  const tamer = !!spec?.tames;
  return `<div class="panel kit companions"><h3>${tamer ? 'The kennel' : 'Bound demons'}</h3>
    <p class="muted">${tamer ? 'One beast fights at your side. Your people gave you the first. Tame a wild beast on a skirmish field, win the battle, and it joins the kennel.' : 'One demon answers the circle at a time. Stronger ones answer at higher levels.'}</p>
    <ul class="plain">${rows}</ul></div>`;
}

/** Wild beasts tamed in the battle just won. */
function viewTamed(): string {
  if (!app.tamed?.length) return '';
  return app.tamed
    .map((id) => {
      const t = baseContent.templates[id];
      return t ? `<div class="rare-mount"><h3>Tamed: ${esc(t.name)}</h3><p>${esc(t.title ?? '')}. It waits in your kennel. Choose it on your sheet to keep it at your side.</p></div>` : '';
    })
    .join('');
}

/** The four rare mounts: which are held, how each is earned and how far the counted feats have come. */
function viewStable(p: Profile): string {
  const owned = p.gear ?? {};
  const level = levelOf(p.sheet);
  const rows = rareMounts(gameData)
    .map((r) => {
      const held = owned[r.id] !== undefined;
      const progress = featProgress(r.id, p.feats);
      const status = held ? (level >= (r.minLevel ?? 1) ? 'In your stable.' : `In your stable. It waits for a rider of level ${r.minLevel}.`) : `Not yet earned.${progress ? ` Progress: ${progress}.` : ''}`;
      return `<li class="mount-card${held ? ' held' : ''}">${mountPicture(r.id)}<div class="mount-words"><h4>${esc(r.name)}</h4><p>${esc(r.desc)}</p>
        <p class="gear-kind">${esc(r.feat ?? '')} ${esc(status)}</p>${r.abilities?.length ? `<p class="gear-kind">In battle: ${r.abilities.map((a) => `${esc(a.name)}. ${esc(a.desc)}`).join(' ')}</p>` : ''}</div></li>`;
    })
    .join('');
  const bred = bredMounts(gameData)
    .map((r) => {
      const held = owned[r.id] !== undefined;
      const people = gameData.races.find((x) => x.id === r.bredBy)?.name;
      const status = held ? 'In your stable.' : level >= (r.level ?? 1) ? 'Yours after your next battle.' : `Yours at level ${r.level}.`;
      return `<li class="mount-card${held ? ' held' : ''}">${mountPicture(r.id)}<div class="mount-words"><h4>${esc(r.name)}</h4><p>${esc(r.desc)}</p>
        <p class="gear-kind">${people ? `Bred by the ${esc(people)} people. ` : ''}${esc(gearEffects(r.id, BRED_TIER, false))} ${esc(status)}</p></div></li>`;
    })
    .join('');
  return `<div class="panel kit stable bred-stable"><h3>Bred by the peoples</h3>
    <p class="muted">Eight mounts, one bred by each people. No enemy drops them. Each is yours when you reach its level, and any commander may ride any of them.</p>
    <ul class="plain mount-cards">${bred}</ul></div>
    <div class="panel kit stable"><h3>The rare stable</h3>
    <p class="muted">Four combat mounts that no enemy drops. Each is earned by a feat on hard and needs a rider of high level. A simulated battle earns none.</p>
    <ul class="plain mount-cards">${rows}</ul></div>`;
}

/** What the defeated dropped in the battle just won. */
function viewDrops(): string {
  if (!app.loot) return '';
  // A field with no gear of its own, such as a dungeon room before the boss, says nothing of drops.
  if (!app.loot.length && !app.mission?.rewards?.length) return '';
  if (!app.loot.length) return `<p><strong>Dropped gear:</strong> none this time. Every defeated enemy has a chance to drop a piece, and a boss always does.</p>`;
  return `<h3>Dropped gear</h3><ul class="plain drops">${app.loot
    .map((d) => `<li>${mountPicture(d.id, 'thumb')}${gearLine(d.id, d.tier)}<br><span class="gear-kind">Dropped by ${esc(d.from)}${d.boss ? ', a boss' : ''}. ${esc(COMPARE_WORDS[d.status])}${d.status === 'new' || d.status === 'better' ? ' Kept.' : ''}</span></li>`)
    .join('')}</ul>`;
}

/** The kit panel on the character sheet: one mount, one charm and one relic. */
function viewKit(p: Profile, locked: boolean): string {
  const owned = p.gear ?? {};
  const slotRow = (slot: KitSlot): string => {
    const held = gameData.loot.items.filter((r) => r.kind === slot && owned[r.id] !== undefined);
    const worn = p.sheet.kit?.[slot]?.id;
    return `<li><strong>${esc(KIT_NAMES[slot])}.</strong> ${held.length ? '' : '<span class="muted">Nothing yet.</span>'}<div class="choice-options">${held
      .map(
        (r) =>
          `<button class="choice-option${slot === 'mount' ? ' with-art' : ''}" data-action="kit-wear" data-slot="${slot}" data-id="${esc(r.id)}" aria-pressed="${worn === r.id}" ${locked ? 'disabled' : ''}>${slot === 'mount' ? mountPicture(r.id, 'thumb') : ''}<span>${gearLine(r.id, owned[r.id] ?? 0)}</span><span>${worn === r.id ? 'In use. Tap to set aside.' : 'Tap to use.'}</span></button>`,
      )
      .join('')}</div></li>`;
  };
  return `<div class="panel kit"><h3>Kit</h3>
    <p class="muted">Gear drops from defeated enemies and comes as spoils after a win. A boss always drops a piece. Tiers run ${gameData.loot.tiers.map((t) => t.name).join(', ')}.</p>
    ${viewOdds()}
    <p class="muted coop-held">Warband spoils: ${coopOnly(gameData).filter((r) => owned[r.id] !== undefined).length} of ${coopOnly(gameData).length} held. Only a battle fought together gives them, and each win pays one.</p>
    <ul class="plain">${KIT_SLOTS.map(slotRow).join('')}</ul></div>`;
}

/** The odds, said plainly: how often gear drops, and how likely each tier is from an enemy, a boss and the spoils. */
function viewOdds(): string {
  const d = app.difficulty;
  const { drops, tiers } = gameData.loot;
  const pct = (x: number): string => `${Math.round(x * 100)}%`;
  const enemy = tierOdds(drops.enemy, drops.rolls[d]);
  const boss = tierOdds(drops.boss, drops.rolls[d]);
  const spoils = tierOdds(drops.victory, drops.rolls[d]);
  const rows = tiers
    .map((t, i) => `<li>${tierBadge(i)} Numbers x${t.scale}. From an enemy ${pct(enemy[i] ?? 0)}, from a boss ${pct(boss[i] ?? 0)}, in the spoils ${pct(spoils[i] ?? 0)}.</li>`)
    .join('');
  return `<details class="odds"><summary>Drop chances on ${esc(d)}</summary>
    <p>Each defeated enemy has a ${pct(drops.chance[d])} chance to drop a piece. A boss always drops one. When a piece drops, its tier falls like this:</p>
    <ul class="plain">${rows}</ul>
    <p class="muted">Harder battles drop more often and lean toward the higher tiers.</p></details>`;
}

function viewSettings(): string {
  const toggle = (k: keyof Settings, label: string): string =>
    `<button data-action="toggle-setting" data-key="${k}" aria-pressed="${app.settings[k]}">${esc(label)}: ${app.settings[k] ? 'On' : 'Off'}</button>`;
  return `<section class="screen title-screen"><h2>Settings</h2><div class="stack">
    ${toggle('reducedMotion', 'Reduced motion')}
    ${toggle('hints', "The Chronicler's hints")}
    ${toggle('showThreat', 'Show enemy reach')}
    ${toggle('sound', 'Sound')}
    ${toggle('shareVisits', 'Share when the game is played')}
    <p class="muted">When this is on, the game tells its server when it is opened and when a battle begins or ends: the commander's first name, the battle and a random number for this device. Nothing else. Only the person who set up the game can read it.</p>
    ${difficultyRow()}
    <button class="primary" data-action="title">Back</button>
  </div></section>`;
}

function postmark(): string {
  return `<svg class="postmark" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="#7a4f12" stroke-width="3"/><circle cx="50" cy="50" r="38" fill="none" stroke="#7a4f12" stroke-width="1.5"/><text x="50" y="47" text-anchor="middle" font-family="Courier New, monospace" font-size="10" fill="#7a4f12">FIELD POST</text><text x="50" y="62" text-anchor="middle" font-family="Courier New, monospace" font-size="10" fill="#7a4f12">SEALED</text></svg>`;
}

function envelope(): string {
  return `<svg class="envelope" viewBox="0 0 72 48" aria-hidden="true"><rect x="1" y="1" width="70" height="46" rx="3" fill="#e8d9b8" stroke="#7a4f12" stroke-width="2"/><polyline points="1,1 36,28 71,1" fill="none" stroke="#7a4f12" stroke-width="2"/><circle cx="36" cy="28" r="6" fill="#8b1d12"/></svg>`;
}

function viewBriefing(): string {
  const m = app.mission;
  if (!m) return viewTitle();
  const vars = chroniclerVars();
  const p = activeProfile();
  const plays = p ? Object.keys(p.wins).length + (p.wins[m.id] ? 1 : 0) : 0;
  // The opening beat: once per commander, before the first dispatch.
  const second = !app.practice && p && m.book === 2 && !seenBeat('secondBook');
  const first = !app.practice && p && !second && !seenBeat('opening');
  const opening = first || second ? chronNote(`<p>${esc(say(first ? 'opening' : 'secondBook'))}</p>`, 'figure', 'beat') : '';
  const ready = validParty(baseContent, m, app.party);
  const decided = app.practice || !m.choice || !!app.choice;
  const field = artUrl(`field-${fieldFor(m.map.flatMap((line) => [...line].map((ch) => TERRAIN_CODES[ch])))}`);
  const dungeon = isDungeon(m.id);
  const run = delveOf(m.id);
  const carried = run && run.room > 0 ? run : undefined;
  // The place itself where it is painted: a campaign mission by its id, every room of a dungeon by the dungeon's. Else the field, as before.
  // The drill yard is practice and has a painting of its own. Other practice fields keep the field.
  const place = app.practice && m.id !== tutorialMission.id ? undefined : placeArt(dungeon ? (parseRoomId(m.id)?.dungeonId ?? '') : m.id);
  const q = m.quoteId ? (quotes.quotes as Record<string, { text: string; chapter: string; verse: number } | undefined>)[m.quoteId] : undefined;
  const orderList = (extra: boolean): string =>
    m.objectives
      .filter((o) => !!o.optional === extra)
      .map((o) => `<li${extra ? ' class="is-extra"' : ''}>${icon(extra ? 'star' : 'tick', 22)}<span>${esc(o.text)}</span></li>`)
      .join('');
  const extras = orderList(true);
  const canSim = !app.practice && !dungeon;
  const difficulty = app.practice
    ? ''
    : carried
      ? `<p class="mg-small">Difficulty: ${esc(app.difficulty)}.</p>`
      : `<section class="mg-brief-block brief-difficulty"><p class="mg-label">Difficulty</p>
          <div class="mg-seg" role="group" aria-label="Difficulty">${(['easy', 'normal', 'hard'] as const).map((d) => `<button class="mg-seg-btn${app.difficulty === d ? ' is-on' : ''}" data-action="difficulty" data-value="${d}" aria-pressed="${app.difficulty === d}">${d.charAt(0).toUpperCase()}${d.slice(1)}</button>`).join('')}</div>
          <p class="mg-small">${esc(DIFFICULTY_LINE[app.difficulty])}</p></section>`;
  return `<section class="mg-screen mg-brief">
    <header class="mg-brief-head">
      ${place ? `<img class="mg-brief-art dispatch-art place-art" src="${place.url}" alt="${esc(place.alt)}" width="1200" height="800" decoding="async">` : field ? `<img class="mg-brief-art dispatch-art" src="${field}" alt="" width="1200" height="800" decoding="async">` : ''}
      <div class="mg-brief-shade"></div>
      <button class="mg-icon-btn" data-action="${dungeon ? 'dungeons' : 'title'}" aria-label="Back">${icon('back')}</button>
      <div class="mg-brief-title"><p class="mg-label chapter">${app.practice ? 'Tutorial' : `Dispatch. ${esc(chapterLine(m))}`}</p><h1 class="mg-h1">${esc(m.title)}</h1></div>
    </header>
    <main class="mg-body">
      ${opening}
      <div class="mg-paper dispatch">
        ${speaker('head-wry', 'The Chronicler writes:')}
        ${m.briefing.map((l) => `<p class="mg-paper-p">${esc(fill(l, vars))}</p>`).join('')}
        ${app.practice ? '' : `<p class="mg-paper-p">${esc(say('missionStart', plays))}</p>`}
        <hr class="mg-rule">
        <p class="mg-paper-label">The principle</p>
        <p class="mg-paper-p principle">${esc(m.principle)}</p>
        ${q ? `<blockquote class="mg-paper-quote quote">${esc(q.text)}<br><span class="speaker">${esc(quotes.source)}, ${esc(q.chapter)}.${q.verse}</span></blockquote>` : ''}
      </div>
      <section class="mg-brief-block">
        <p class="mg-label">Your orders</p>
        <ul class="mg-list">${orderList(false)}</ul>
        ${extras ? `<p class="mg-small">For a higher score</p><ul class="mg-list">${extras}</ul>` : ''}
      </section>
      ${carried ? `<div class="mg-paper">${viewCarried(carried)}</div>` : viewParty(m)}
      ${dungeon ? `<p class="mg-small">Nothing heals between rooms. Wounds, losses and spent potions go with you to the next door.</p>` : ''}
      ${viewChoice(m, vars)}
      ${viewWager(m, vars)}
      ${difficulty}
      ${ready && !decided ? `<p class="mg-small" role="status">Answer the Chronicler before you take command.</p>` : ''}
      ${canSim ? `<p class="mg-small">A simulated battle is fought by your captains. You read the turn reports, and the score is halved.</p>` : ''}
    </main>
    ${dock(`${canSim ? `<button class="mg-btn mg-btn--ghost mg-btn--fit" data-action="simulate" ${ready && decided ? '' : 'disabled'}>Simulate</button>` : ''}<button class="mg-btn mg-btn--primary" data-action="begin" ${ready && decided ? '' : 'disabled'}>Take command</button>`)}
  </section>`;
}

/** The Chronicler's question before the battle: two answers, each one changes the field. */
function viewChoice(m: MissionData, vars: Record<string, string>): string {
  if (app.practice || !m.choice) return '';
  return `<section class="mg-card mg-brief-card choice"><h2 class="mg-label">The Chronicler asks</h2>
    <p class="mg-p">${esc(fill(m.choice.prompt, vars))}</p>
    <div class="choice-options">${m.choice.options
      .map(
        (o) =>
          `<button class="mg-option choice-option${app.choice === o.id ? ' is-on on' : ''}" data-action="choice-pick" data-id="${esc(o.id)}" aria-pressed="${app.choice === o.id}"><span class="mg-radio"></span><span class="mg-option-main"><strong>${esc(o.label)}</strong><span>${esc(fill(o.text, vars))}</span></span></button>`,
      )
      .join('')}</div>
  </section>`;
}

/** The optional wager. Accepting it changes the terms of the battle and pays bonus score on a win. */
function viewWager(m: MissionData, vars: Record<string, string>): string {
  const g = wagerFor(m);
  if (!g) return '';
  const on = app.gambit === g.id;
  const terms = fill(g.terms, { ...vars, turns: String(gambitTurns(m)) });
  return `<section class="mg-card mg-brief-card wager"><p class="mg-label">A wager</p>
    <h2 class="mg-h3">${esc(g.name)}</h2>
    <p class="mg-p">${esc(fill(g.offer, vars))}</p>
    <p class="mg-p"><strong>Terms:</strong> ${esc(terms)} <strong>Bonus:</strong> +${g.bonus} score.</p>
    <button class="mg-btn mg-btn--fit${on ? ' is-on' : ''}" data-action="wager-toggle" aria-pressed="${on}">${on ? `${icon('tick', 20)}Wager accepted. Tap to withdraw` : 'Accept the wager'}</button>
    <p class="mg-small">The wager is optional. Refusing it costs nothing.</p>
  </section>`;
}

/** A card note may hold only under a calling: Izzee's speaks of a dwarf healer, so it shows while Izzee is one. */
interface NoteWhen {
  raceId?: string;
  classId?: string;
  role?: string;
}

/** Trait and words for a companion: Matt's own for the people he named, written ones for the rest. */
function companionWords(c: { templateId: string; trait?: string | undefined; about?: string | undefined }): { name: string; trait: string; about: string; note: string; message: string } {
  const name = baseContent.templates[c.templateId]?.name ?? c.templateId;
  const mine = (personal.companions as { name: string; trait?: string | null; about?: string | null; note?: string | null; message?: string | null; noteWhen?: NoteWhen | null }[]).find((x) => x.name === name);
  const when = mine?.noteWhen;
  const k = callingsOf()?.[c.templateId];
  const fits = !when || (!!k && (!when.raceId || k.raceId === when.raceId) && (!when.classId || k.classId === when.classId) && (!when.role || fieldBase().templates[c.templateId]?.role === when.role));
  return { name, trait: mine?.trait ?? c.trait ?? '', about: mine?.about ?? c.about ?? '', note: fits ? (mine?.note ?? '') : '', message: mine?.message ?? '' };
}

/** What is picked so far for one of the family: the saved calling to begin with, then every tap since. */
function musterEdit(who: string): MusterEdit {
  if (!app.muster) return {};
  const saved = callingsOf()?.[who];
  return (app.muster.draft[who] ??= saved ? { ...saved, ...(saved.traits ? { traits: [...saved.traits] } : {}) } : {});
}

/** Save what is picked for one of the family, once it names a people and a class. A name or a trait pair that will not stand is left out. */
function commitMuster(who: string): void {
  const p = activeProfile();
  const d = app.muster?.draft[who];
  if (!d || !d.raceId || !d.classId) return;
  if (sharedPick()) {
    // From the seat picker: the choice is this device's own, for shared play, and no save is touched.
    rememberSeatCalling(gameData, who, { raceId: d.raceId, classId: d.classId, ...(d.look ? { look: d.look } : {}), ...(d.gender ? { gender: d.gender } : {}), ...(d.specId ? { specId: d.specId } : {}), ...(d.traits?.length === 2 ? { traits: [...d.traits] } : {}) });
    return;
  }
  if (!p) return;
  const own = baseContent.templates[who]?.name ?? '';
  const name = (d.name ?? '').trim();
  const c: Calling = {
    raceId: d.raceId,
    classId: d.classId,
    ...(d.look ? { look: d.look } : {}),
    ...(d.gender ? { gender: d.gender } : {}),
    ...(d.specId ? { specId: d.specId } : {}),
    ...(name && name !== own ? { name } : {}),
    ...(d.traits?.length === 2 ? { traits: [...d.traits] } : {}),
  };
  if (!validCalling(gameData, c)) return;
  writeProfile(slots().active, { ...p, callings: { ...(callingsOf() ?? {}), [who]: c }, updated: Date.now() });
}

/** The company screen: six cards, those who come as they are, the way on, and the editor for the one being changed. */
function companyView(): CompanyView {
  const p = activeProfile();
  const hero = listenerSheet();
  const level = levelOf(hero);
  const raceName = (id: string | undefined): string => raceOf(gameData, id)?.name ?? '';
  const className = (id: string | undefined): string => gameData.classes.find((c) => c.id === id)?.name ?? '';
  const six = roster.filter((c) => c.chooses);
  const cards = six.map((c) => {
    const w = companionWords(c);
    const k = callingsOf()?.[c.templateId];
    const spec = k ? specsOf(gameData, k.classId).find((x) => x.id === k.specId) : undefined;
    // In a save commanded by the one this seat is seen as, the seat does not march: there is one of him.
    const home = !sharedPick() && isCommander(c.templateId, activeProfile()?.sheet.name);
    const as = home ? `. This seat stays home while ${activeProfile()?.sheet.name ?? 'he'} commands` : k?.name && k.name !== w.name ? `. As ${k.name}` : '';
    return {
      id: c.templateId,
      name: w.name,
      calling: `${raceName(k?.raceId)} ${className(k?.classId)}`.trim(),
      path: `${spec ? `${spec.name} path` : ''}${as}`,
      role: fieldBase().templates[c.templateId]?.role ?? 'damage',
      picture: companionPicture(c, w.name, level, k),
      classId: k?.classId,
    };
  });
  const fixed = roster
    .filter((c) => c.personal && !c.chooses)
    .map((c) => {
      const name = baseContent.templates[c.templateId]?.name ?? c.id;
      const own = (personal.companions as { name: string; company?: string | null }[]).find((x) => x.name === name);
      return { name, line: `${c.calling}.${own?.company ? ` ${own.company}` : ''}`, role: baseContent.templates[c.templateId]?.role ?? 'damage', picture: companionPicture(c, name, level), classId: c.classId, zoom: 1.9 };
    });
  const save = loadBattle();
  const next = p ? missions.find((m) => !p.wins[m.id]) : undefined;
  const march = app.afterMuster
    ? { action: 'muster-go', title: 'March', sub: next ? `Mission ${next.order}: ${next.title}` : '' }
    : save
      ? { action: 'continue', title: 'Continue battle', sub: findMission(save.missionId)?.title ?? '' }
      : next && p && missionOpen(p, next)
        ? { action: 'mission', id: next.id, title: 'March', sub: `Mission ${next.order}: ${next.title}` }
        : { action: 'campaign', title: 'Campaign map', sub: 'Every mission is won' };
  const open = app.muster?.open;
  const c = six.find((x) => x.templateId === open);
  let editor: CompanyView['editor'];
  if (c && open && !musterLocked()) {
    const w = companionWords(c);
    const k = callingsOf()?.[open];
    const d = musterEdit(open);
    const tier = app.muster?.tier ?? 't1';
    const pair = k ? { raceId: k.raceId, classId: k.classId, ...(k.look ? { look: k.look } : {}), ...(k.gender ? { gender: k.gender } : {}), ...(k.specId ? { specId: k.specId } : {}) } : undefined;
    const t = fieldBase().templates[open];
    const starter = starterOf(gameData, open);
    const picked = d.traits ?? k?.traits ?? [];
    const raceId = k?.raceId ?? '';
    const classId = k?.classId ?? '';
    const race = gameData.races.find((r) => r.id === raceId);
    const sex = k?.gender ? { gender: k.gender } : {};
    const held = k ? callingSheet(gameData, 'x', { raceId, classId, ...(k.specId ? { specId: k.specId } : {}) }) : undefined;
    editor = {
      id: open,
      name: w.name,
      headline: `${w.trait ? `${w.trait}. ` : ''}${raceName(k?.raceId)} ${className(k?.classId)}.`,
      message: w.message,
      board: {
        act: 'muster',
        classAction: 'muster-class',
        who: open,
        title: `${raceName(raceId)} ${className(classId)}`.trim(),
        raceId,
        classId,
        role: t?.role ?? 'damage',
        gender: shownGender({ raceId: k?.raceId, classId: k?.classId, look: k?.look, gender: k?.gender ?? castGender(c) }),
        tier,
        view: app.muster?.view ?? 'front',
        stage: companionPicture(c, w.name, tier === 't1' ? 1 : tier === 't2' ? 10 : 20, pair),
        // Each face is the pairing it would make: that people in the class chosen, or the people chosen in that class.
        peoples: gameData.races.map((r) => ({ id: r.id, name: r.name, face: companionPicture(c, w.name, 1, { raceId: r.id, classId, ...sex }), on: r.id === raceId })),
        classes: figureList().map((f) => ({ id: f.classId, classId: f.classId, name: className(f.classId), face: k ? companionPicture(c, w.name, 1, { raceId, classId: f.classId, ...sex }) : figureTile(f.look, 't1'), on: f.classId === classId, closed: closedWhy(race, f.classId) })),
        hand: held ? inHand(held.weapon, held.offhand, { compact: true }) : '',
        said: app.muster?.said,
      },
      facts: t ? `${ROLE_WORDS[t.role] ?? ''}. ${t.abilities.map((a) => a.name).join(', ')}.` : '',
      specs: k ? specsOf(gameData, k.classId).map((x) => ({ id: x.id, name: x.name, on: x.id === k.specId })) : [],
      traits: companionTraits(gameData).map((x) => ({ id: x.id, name: x.name, body: `${x.benefit.text} ${x.cost.text}`, on: picked.includes(x.id) })),
      fightsAs: d.name ?? k?.name ?? w.name,
      gift: baseContent.templates[open]?.abilities.find((a) => a.id === c.gift?.ability)?.name ?? '',
      atStarter: !!starter && !!k && k.raceId === starter.raceId && k.classId === starter.classId && k.specId === starter.specId && !k.name && !k.traits,
      opening: app.muster?.opening === true,
    };
  }
  const line = musterLocked() ? say('musterChange') : say('muster');
  return { cards, fixed, note: chronNote(`<p>${esc(line)}</p>`), locked: musterLocked(), march, editor };
}

const ROLE_WORDS: Record<string, string> = { damage: 'Damage', tank: 'Tank', healer: 'Healer' };

/** The pre-mission party panel: three to nine companions from the roster, with a warning when a role is missing. */
function viewParty(m: MissionData): string {
  const { min: size, max: most } = partyRoom(m);
  const chosen = app.party.map((t) => roster.find((c) => c.templateId === t)).filter((c) => !!c);
  const names = app.party.map((t) => baseContent.templates[t]?.name ?? t);
  const heroRole = heroTemplate(gameData, listenerSheet()).role;
  // The drill yard fields the ready-made units. Every other battle fields the company as it chose.
  const units = app.practice ? baseContent : fieldBase();
  const callings = app.practice ? undefined : callingsOf();
  const roles = new Set<string>([heroRole, ...app.party.map((t) => units.templates[t]?.role ?? '')]);
  const missing = ['tank', 'healer', 'damage'].filter((r) => !roles.has(r));
  const warn =
    app.party.length < size
      ? `<p class="party-warn" role="status">Choose ${size - app.party.length} more to march.</p>`
      : missing.length
        ? `<p class="party-warn" role="status">Warning: this party has no ${esc(missing.join(' and no '))}. You may still march.</p>`
        : '';
  const voice = chosen[m.order % Math.max(1, chosen.length)];
  const word = voice && !app.practice ? `<p><em>${esc(fill(pick(chronicler.companions[voice.id], m.order), chroniclerVars()))}</em></p>` : '';
  const hero = listenerSheet();
  const level = levelOf(hero);
  const face = (c: (typeof roster)[number]): string => {
    const name = baseContent.templates[c.templateId]?.name ?? c.id;
    const mine = callingsOf()?.[c.templateId];
    return pictureCard(companionPicture(c, name, level, mine), { name, classId: c.chooses ? mine?.classId : c.classId, cls: 'sm', caption: name, inline: true });
  };
  // The party as it marches: two across, each with a portrait, a name and a role.
  const person = (pic: Portrait, name: string, classId: string | undefined, role: string, zoom?: number): string =>
    `<div class="mg-brief-person">${portrait(pic, { w: 56, h: 64, zoom: zoom ?? 1.75, head: 0.4, name, classId })}<span class="mg-brief-who"><span class="mg-brief-name">${esc(name)}</span><span class="mg-role mg-role--${esc(role || 'damage')}">${roleMark(role || 'damage')}</span></span></div>`;
  const people = [
    person(heroPicture(hero), hero.name, hero.classId, heroRole),
    ...chosen.map((c) => {
      const name = baseContent.templates[c.templateId]?.name ?? c.id;
      const mine = callingsOf()?.[c.templateId];
      return person(companionPicture(c, name, level, mine), name, c.chooses ? mine?.classId : c.classId, units.templates[c.templateId]?.role ?? '', c.personal && !c.chooses ? 1.9 : undefined);
    }),
  ].join('');
  const open = !app.practice && !!app.partyOpen;
  const head = `<div class="mg-brief-row"><p class="mg-label">Your party</p>${app.practice ? '' : `<button class="mg-link" data-action="party-open" aria-label="${open ? 'Done choosing the party' : 'Change party'}">${open ? 'Done' : 'Change'}</button>`}</div>
    <div class="mg-brief-party party-line" role="group" aria-label="${esc(`${heroName()} (${heroRole})${names.length ? `, ${names.join(', ')}` : ''}`)}">${people}</div>`;
  if (app.practice) return `<section class="mg-brief-block">${head}<p class="mg-p"><em>${esc(say('drillParts'))}</em></p></section>`;
  // A party may grow past the mission's own places. The closed panel says so while anyone is left to add.
  const spare = marchRoster().length > app.party.length && app.party.length < most;
  const more = spare ? `<p class="mg-p muted party-more">Up to ${most + 1} may march. Press Change to add companions.</p>` : '';
  if (!open) return `<section class="mg-brief-block">${head}${word ? word.replace('<p>', '<p class="mg-p">') : ''}${more}${warn}</section>`;
  void face;
  const cards = marchRoster()
    .map((c) => {
      const t = units.templates[c.templateId];
      const mine = c.chooses ? callings?.[c.templateId] : undefined;
      const w = companionWords(c);
      const on = app.party.includes(c.templateId);
      const full = !on && app.party.length >= most;
      const art = face(c);
      const as = mine?.name && mine.name !== w.name ? ` as ${mine.name}` : '';
      const words = `<span class="card-title">${esc(w.name)}${esc(as)}${w.trait ? `, ${esc(w.trait)}` : ''}</span>
        <span class="card-body">${esc(mine ? callingTitle(gameData, mine) : c.calling)}. Role: ${esc(t?.role ?? '')}.${w.about ? ` ${esc(w.about)}` : ''}${w.note ? ` <em>${esc(w.note)}</em>` : ''}<br><span class="muted">${esc((t?.abilities ?? []).map((a) => a.name).join(', '))}</span></span>`;
      return `<button class="card party-card ${art ? 'with-art' : ''}" data-action="party-toggle" data-id="${esc(c.id)}" aria-pressed="${on}" ${full ? 'disabled' : ''}>
        ${art ? `${art}<span class="card-text">${words}</span>` : words}
      </button>`;
    })
    .join('');
  // Seven companions join as the campaign is won. The picker names the next one and the battle that brings them.
  const due = nextToJoin(roster, missions.map((x) => x.id), activeProfile()?.wins);
  const dueAt = due ? missions.find((x) => x.id === due.joins) : undefined;
  const toJoin = due && dueAt ? `<p class="mg-p muted party-next">Next to join: ${esc(baseContent.templates[due.templateId]?.name ?? due.id)}, once you win ${esc(dueAt.title)}.</p>` : '';
  return `<section class="mg-brief-block">${head}<p class="mg-p">Choose ${size} to ${most} companions. A sound party has a tank, a healer and damage. Each companion past ${size} makes the enemy stronger.</p><p class="mg-p party-count" role="status">${app.party.length + 1} of ${most + 1} march.</p><div class="cards mg-brief-cards">${cards}</div>${toJoin}${warn}<button class="mg-btn mg-btn--fit" data-action="party-open">Done</button></section>`;
}

function viewUnitCard(game: GameState, u: Unit): string {
  const t = template(content, u);
  const isMine = commands(u);
  const chosen = isMine ? currentAbility(u) : undefined;
  const statuses = u.statuses.filter((s) => s.kind !== 'braced');
  return `<div class="unit-card">
    <h3>${esc(isMine ? u.name : `Enemy ${u.name}`)}${u.isHero ? ' <span class="muted">(hero)</span>' : ''}</h3>
    <div class="stats">${esc(t.title)} · ${esc(t.role)} · HP ${u.hp}/${u.maxHp} · move ${t.move} · initiative ${t.initiative} · armour ${Math.round(t.defence * 100)}% · morale ${Math.min(10, u.morale)}/10</div>
    <div class="hpbar ${isMine ? '' : 'enemy'}"><span style="width:${Math.round((100 * u.hp) / u.maxHp)}%"></span></div>
    ${statuses.length ? `<div class="tags">${statuses.map((s) => `<span class="tag">${esc(statusTag(content, u, s))}</span>`).join('')}</div>` : ''}
    ${(t.passives ?? []).map((id) => PASSIVE_TEXT[id]).filter((x) => !!x).map((x) => `<p class="passive"><strong>${esc(x.name)}.</strong> ${esc(x.text)}</p>`).join('')}
    ${t.boss && !isMine ? `<p class="passive"><strong>Boss.</strong> Always drops gear when defeated, and from better odds.</p>` : ''}
    <div class="abilities">
      ${(u.decoy ? [] : abilitiesOf(content, u))
        .map((a) => {
          const cd = u.cooldowns[a.id] ?? 0;
          const left = chargesLeft(u, a);
          const spent = left <= 0;
          const label = `${a.name}${a.charges !== undefined ? ` (${Math.max(0, left)} use${left === 1 ? '' : 's'} left)` : ''}${a.id.startsWith('item:') ? ' (item)' : ''}`;
          // The words on a card are written for a new commander. The line after them is what this unit does now.
          const reach = `<br><span class="ability-now">In this battle: ${esc(abilityLine(a))}</span>`;
          // A unit's abilities are picked in the row under the map. Here each is spelled out.
          return isMine
            ? `<div class="ability-card${chosen === a.id ? ' is-on' : ''}"><span><strong>${esc(label)}</strong><br><span class="muted">${esc(a.desc)}</span>${reach}</span><span class="cd">${spent ? 'spent' : cd ? `ready in ${cd}` : 'ready'}</span></div>`
            : `<div class="tag" style="border-radius:8px">${esc(label)}: ${esc(a.desc)}${reach}${cd ? ` Ready in ${cd}.` : ''}</div>`;
        })
        .join('')}
    </div>
    ${isMine ? `<div class="row" style="margin-top:8px"><button class="small" data-action="hold">Hold and brace</button><button class="small" data-action="next-unit">Next unit</button><button class="small ghost" data-action="deselect">Close</button></div>` : ''}
  </div>`;
}

function fallenPicker(game: GameState, u: Unit): string {
  const ab = ability(content, u, currentAbility(u));
  if (ab?.target !== 'fallen-ally') return '';
  const fallen = game.units.filter((x) => x.side === 'player' && x.state === 'fallen' && !x.summonerId);
  if (!fallen.length) return `<p class="muted">No fallen ally to raise.</p>`;
  return `<div class="row">${fallen.map((f) => `<button class="small" data-action="target-fallen" data-id="${esc(f.id)}">Raise ${esc(f.name)}</button>`).join('')}</div>`;
}

/** One of the cast as a commander. One who chooses wears the calling's painting. A ready-made one wears their own. */
const castPicture = (c: (typeof roster)[number], name: string, level: number, k: Pick<Calling, 'raceId' | 'classId' | 'gender' | 'look' | 'specId'>): Portrait => (c.chooses ? companionPicture(c, name, level, k) : companionPicture(c, name, level));

/** The picture a warband seat's commander goes by, on every device alike: one of the family under the calling the seat carries, or the seat's own commander. */
function seatPicture(seat: WarbandSeat, level: number): { picture: Portrait; classId: string } {
  const me = seat.c ? roster.find((x) => x.templateId === seat.c!.id) : undefined;
  if (seat.c && me) return { picture: castPicture(me, seat.n, level, seat.c.k), classId: seat.c.k.classId };
  return { picture: heroPicture(seat.sh), classId: seat.sh.classId };
}

/** A small round face for a seat in the warband's list. */
function seatFace(seat: WarbandSeat | null | undefined, level: number): string {
  if (!seat) return '';
  const f = seatPicture(seat, level);
  return portrait(f.picture, { w: 44, h: 44, zoom: 1.9, head: 0.46, round: true, name: seat.n, classId: f.classId, decorative: true });
}

/** The picture a unit goes by in the tray: the commander, one of the company, or the class crest. */
function unitFace(u: Unit): { picture: Portrait; classId: string | undefined } {
  const crest: Portrait = { kind: 'crest', step: 5 };
  const g = app.duel?.band ? app.band?.game : undefined;
  if (g) {
    // A warband battle: each seat's commander and companion wear what that seat chose.
    const level = levelOf(g.pl[0]?.sh ?? listenerSheet());
    const entry = (id: string) => roster.find((x) => x.templateId === id);
    if (u.isHero) {
      const seat = g.pl.find((_, i) => seatTemplateId(i) === u.templateId);
      return seat ? seatPicture(seat, level) : { picture: crest, classId: undefined };
    }
    const c = entry(u.templateId);
    if (!c) return { picture: crest, classId: undefined };
    const k = g.pl.find((p) => p?.p.includes(u.templateId))?.y?.[u.templateId] ?? starterOf(gameData, u.templateId);
    return { picture: companionPicture(c, u.name, level, k), classId: c.chooses ? k?.classId : c.classId };
  }
  if (app.duel && u.isHero) {
    // A duel or co-op: each commander wears their own painting, on both devices.
    const d = u.templateId === HERO_TEMPLATE_ID ? app.duel.players[0] : u.templateId === RIVAL_TEMPLATE_ID ? app.duel.players[1] : undefined;
    const me = d?.cast ? roster.find((x) => x.templateId === d.cast!.id) : undefined;
    if (d?.cast && me) return { picture: castPicture(me, d.name, levelOf(d.sheet), d.cast.k), classId: d.cast.k.classId };
    if (d) return { picture: heroPicture(d.sheet), classId: d.sheet.classId };
  }
  if (app.duel || app.practice) return { picture: crest, classId: undefined };
  const hero = listenerSheet();
  if (u.isHero) return { picture: heroPicture(hero), classId: hero.classId };
  const c = roster.find((x) => x.templateId === u.templateId);
  if (!c) return { picture: crest, classId: undefined };
  const mine = callingsOf()?.[c.templateId];
  return { picture: companionPicture(c, u.name, levelOf(hero), mine), classId: c.chooses ? mine?.classId : c.classId };
}

/** A few words under an ability's name: what it does now, or when it comes back. */
function abilityNote(u: Unit, a: AbilityDef): string {
  const cd = u.cooldowns[a.id] ?? 0;
  if (chargesLeft(u, a) <= 0) return 'Spent';
  if (cd) return `In ${cd} turn${cd === 1 ? '' : 's'}`;
  const first = abilityLine(a).split(/[,.;]/)[0]?.replace(/ damage$/, '').trim();
  return first || 'Ready';
}

/** The row under the map: the units this player commands, each with its health and the state of its order. */
function viewTray(game: GameState): string {
  return activeUnits(game, 'player')
    .filter(commands)
    .map((u) => {
      const on = u.id === app.selectedId;
      const pct = Math.max(0, Math.min(100, Math.round((100 * u.hp) / u.maxHp)));
      const state = on ? 'Writing' : app.orders.has(u.id) ? `${icon('tick', 16)}Ordered` : 'No order';
      const face = unitFace(u);
      return `<button class="mg-unit${on ? ' is-on' : ''}" data-action="pick-unit" data-id="${esc(u.id)}" aria-pressed="${on}">${portrait(face.picture, { w: 44, h: 44, zoom: 1.9, head: 0.46, round: true, name: u.name, classId: face.classId, decorative: true })}<span class="mg-unit-name">${esc(u.name)}</span><span class="mg-hp" role="img" aria-label="Health ${pct} percent"><span class="mg-hp-fill" style="display:block;width:${pct}%"></span></span><span class="mg-unit-state${!on && app.orders.has(u.id) ? ' is-done' : ''}">${state}</span></button>`;
    })
    .join('');
}

/** One row of abilities for the unit being ordered. The long card below spells each out. */
function viewAbilityRow(u: Unit): string {
  if (u.decoy) return '';
  const chosen = currentAbility(u);
  return abilitiesOf(content, u)
    .map((a) => {
      const off = (u.cooldowns[a.id] ?? 0) > 0 || chargesLeft(u, a) <= 0;
      const on = chosen === a.id && !off;
      return `<button class="mg-ability${on ? ' is-on' : ''}${off ? ' is-off' : ''}" data-action="select-ability" data-id="${esc(a.id)}" aria-pressed="${on}"${off ? ' disabled' : ''}>${esc(a.name)}<span class="mg-ability-note">${esc(abilityNote(u, a))}</span></button>`;
    })
    .join('');
}

function viewBattle(): string {
  const game = app.game;
  const m = app.mission;
  if (!game || !m) return viewTitle();
  const visible = visibleHexes(game, 'player', sight(game));
  const sel = app.selectedId ? getUnit(game, app.selectedId) : undefined;
  let reach: Set<string> | undefined;
  let targets: Set<string> | undefined;
  if (sel && isActive(sel)) {
    reach = new Set(
      [...reachable(game, sel, moveAllowance(sel, template(content, sel).move)).entries()].filter(([k, node]) => node.land && k !== key(sel.pos)).map(([k]) => k),
    );
    const ab = ability(content, sel, currentAbility(sel));
    const end = plannedEnd(sel);
    targets = new Set(
      activeUnits(game)
        .filter((x) => (ab?.target === 'ally' ? x.side === 'player' : ab?.target === 'enemy' ? x.side === 'enemy' && seesUnit(game, 'player', visible, x) : false))
        .filter((x) => ab && distance(end, x.pos) <= reachOf(game, ab))
        .map((x) => x.id),
    );
  }
  const board = renderBoard(content, game, {
    visible,
    selectedId: app.selectedId,
    reach,
    targets,
    threat: app.settings.showThreat ? threatHexes(game, visible) : undefined,
    orders: app.orders,
    banner: banner().colour,
    crest: banner().crest,
    showThreat: app.settings.showThreat,
    ...(app.duel?.band ? { allies: new Set(game.units.filter((u) => u.side === 'player' && !commands(u)).map((u) => u.id)) } : {}),
  });

  // The first mission's hints are for a lone commander learning the game. A shared or posted battle goes without them.
  const hintLines = !app.duel && (app.settings.hints || app.practice) && m.tutorial ? m.tutorial[String(game.turn)] : undefined;
  const hint =
    hintLines && app.hintTurnDismissed !== game.turn
      ? `<aside class="mg-hint">${chronNote(`${hintLines.map((l) => `<p>${esc(fill(l, { name: heroName() }))}</p>`).join('')}<button class="small" data-action="dismiss-hint">Understood</button>`)}</aside>`
      : '';

  const inspect = app.inspectId ? getUnit(game, app.inspectId) : undefined;
  const card = inspect && isActive(inspect) ? viewUnitCard(game, inspect) : `<p class="muted">${app.duel?.band ? `Tap one of your units to give it orders: ${esc(activeUnits(game, 'player').filter(commands).map((u) => u.name).join(', ') || 'none still stand')}. Units without orders brace.` : 'Tap one of your units to give it orders. Units without orders brace.'}</p>`;

  const mine = activeUnits(game, 'player');
  const ordersList = mine
    .map((u) => {
      if (!commands(u)) return `<li><strong>${esc(u.name)}</strong>: <span class="muted">under ${esc(commanderOf(u))}'s command</span></li>`;
      const o = app.orders.get(u.id);
      const p = o ? predict(game, o) : { text: 'braces (no order)', warn: false };
      return `<li><strong>${esc(u.name)}</strong>${app.duel?.band ? ' (yours)' : ''}: <span class="${p.warn ? 'warn' : 'pred'}">${esc(p.text)}</span></li>`;
    })
    .join('');

  const report = app.report ? viewReport(game, app.report) : '';
  const hands = mine.filter(commands);
  const ordered = hands.filter((u) => app.orders.has(u.id)).length;
  const writing = sel && commands(sel) && isActive(sel) ? sel : undefined;
  // One or two lines on what the order in hand will do.
  const line = !writing
    ? hands.length
      ? 'Tap one of your units, here or on the map, to give it orders.'
      : 'None of your units still stand.'
    : app.aiming
      ? 'Tap a hex on the map to aim.'
      : (() => {
          const o = app.orders.get(writing.id);
          const p = o ? predict(game, o) : { text: 'braces (no order). Tap a hex to move or an enemy to attack.', warn: false };
          return `<span class="${p.warn ? 'mg-warn' : ''}"><strong>${esc(writing.name)}</strong> ${esc(p.text)}</span>`;
        })();
  const whose = app.duel ? `${esc(heroName())}'s orders` : app.practice ? 'Tutorial' : `${game.difficulty[0]?.toUpperCase() ?? ''}${esc(game.difficulty.slice(1))}`;
  return `<section class="mg-screen mg-battle">
    <header class="mg-bar">
      <button class="mg-icon-btn" data-action="menu" aria-label="Menu">${icon('menu')}</button>
      <h1 class="mg-bar-title turn">Turn ${game.turn} of ${game.maxTurns}</h1>
      ${app.duel?.band ? `<button class="mg-chip mg-bar-chip" data-action="band-share">Share the latest</button>` : ''}
      <button class="mg-chip mg-bar-chip" data-action="toggle-threat" aria-pressed="${app.settings.showThreat}">${icon('eye', 20)}Enemy reach</button>
    </header>
    ${app.duel?.band && app.bandNote ? `<p class="notice" role="status">${esc(app.bandNote)}</p>` : ''}
    <div class="battle">
      <div class="battle-map">
        <div class="board-wrap field-${fieldFor(Object.values(game.map.terrain))}">${board}</div>
      </div>
      <div class="stack mg-battle-side">
        ${app.duel ? `<p class="mg-label">${whose}</p>` : ''}
        <div class="mg-tray" data-keep="battle-tray">${viewTray(game)}</div>
        ${writing ? `<div class="mg-abilities" data-keep="battle-abilities">${viewAbilityRow(writing)}</div>${fallenPicker(game, writing)}` : ''}
        <p class="mg-small mg-battle-line" role="status">${line}</p>
        <div class="panel">${card}</div>
        <div class="panel">
          <h2 class="mg-battle-title">${esc(m.title)}</h2>
          ${app.duel ? '' : `<p class="muted" style="margin:0 0 8px">${whose}</p>`}
          <h3>Orders for turn ${game.turn}</h3>
          <ul class="orders-list">${ordersList}</ul>
          ${viewClashOffer(game)}
          ${viewSpies(game)}
          ${postNote()}
          <p class="muted" style="margin-bottom:0">Predictions assume the target stays put. The enemy seals its orders at the same moment.</p>
        </div>
        ${viewObjectives(game)}
      </div>
      <div class="legend"><span>Your units: banner colour, solid edge</span>${app.duel?.band ? '<span>Other players: grey-blue</span>' : ''}<span>Enemy: red, dashed edge</span><span>Teal: where you can move</span><span>Red shade: enemy reach</span><span>Dark shade: fog, out of sight</span></div>
    </div>
    <div class="mg-battle-foot">
      ${hint}
      <footer class="mg-dock">
        <button class="mg-btn mg-btn--ghost mg-btn--fit" data-action="undo" ${app.history.length ? '' : 'disabled'}>${icon('undo', 20)}Undo</button>
        <button class="mg-btn mg-btn--primary seal" data-action="seal"><span>Seal orders<span class="mg-btn-sub">${ordered} of ${hands.length} have orders</span></span></button>
      </footer>
    </div>
    ${report}
  </section>`;
}

/** The offer to fight the next exchange in first person. It is always a choice, never a step the battle needs. */
function viewClashOffer(game: GameState): string {
  if (app.duel) return '';
  const foe = clashFoes(content, game)[0];
  if (!foe) return `<p class="muted clash-offer">First person: when an enemy is within your commander's reach, you can fight it through the commander's eyes.</p>`;
  return `<div class="clash-offer"><button class="small" data-action="clash-open" data-id="${esc(foe.id)}">Fight ${esc(foe.name)} through the commander's eyes</button></div>`;
}

/** The first-person clash, drawn from the battle as it stands. */
function viewClashScreen(): string {
  const game = app.game;
  const c = app.clash;
  const hero = game?.units.find((u) => u.side === 'player' && u.isHero);
  const foe = game && c ? getUnit(game, c.foeId) : undefined;
  if (!game || !c || !hero || !foe) {
    app.clash = undefined;
    return viewBattle();
  }
  const over = game.outcome !== 'ongoing';
  const foes = over ? [] : clashFoes(content, game);
  const facing = foes.some((f) => f.id === foe.id);
  const t = template(content, foe);
  const seen = visibleHexes(game, 'player', sight(game));
  // A friend who has fallen gives way to the commander.
  const friends = clashFriends(game);
  const friend = friends.find((f) => f.id === c.friendId) ?? hero;
  const choices = clashChoices(content, game, hero, foe, friend).map((x) => {
    if (x.aim === 'aid') {
      // A heal gives back no more than the friend has lost.
      const mends = x.ability.effects.some((e) => e.kind === 'heal');
      const heal = x.ability.effects.reduce((sum, e) => (e.kind === 'heal' ? sum + Math.min(e.amount, friend.maxHp - friend.hp) : sum), 0);
      return mends ? { ...x, heal } : x;
    }
    if (x.aim !== 'strike') return x;
    const damage = x.ability.effects.reduce((sum, e) => (e.kind === 'damage' ? sum + hitDamage(content, game, hero, foe, e.amount, e.dtype).amount : sum), 0);
    return damage ? { ...x, damage } : x;
  });
  // Another enemy's taunt outranks the foe in front, so it is the one offered next.
  const pull = isActive(hero) ? taunter(game, hero) : undefined;
  const next = foes.find((f) => f.id !== foe.id);
  const caster = abilitiesOf(content, hero).find((a) => a.target === 'enemy')?.spell === true;
  // The hands in the picture follow the commander's class and weapon.
  const sheet = app.duel ? app.duel.players[app.duel.turn].sheet : activeProfile()?.sheet;
  const scene: ClashScene = {
    missionTitle: app.mission?.title ?? '',
    turn: game.turn,
    maxTurns: game.maxTurns,
    hero: { name: hero.name, hp: hero.hp, maxHp: hero.maxHp, down: !isActive(hero), statuses: hero.statuses.map((x) => x.kind), caster, hands: hero.statuses.some((x) => x.kind === 'transform') ? 'none' : handStyle({ classId: sheet?.classId, weapon: sheet?.weapon, caster }) },
    foe: { name: foe.name, title: t.title, kind: foe.templateId, hp: foe.hp, maxHp: foe.maxHp, role: t.role, shape: t.shape, boss: t.boss === true, down: !isActive(foe), distance: distance(hero.pos, foe.pos), statuses: foe.statuses.map((x) => x.kind) },
    banner: banner().colour,
    terrain: terrainAt(game, foe.pos),
    others: activeUnits(game, 'enemy').filter((u) => u.id !== foe.id && seesUnit(game, 'player', seen, u)).length,
    choices,
    targets: foes.map((f) => {
      const ft = template(content, f);
      return { id: f.id, name: f.name, kind: f.templateId, role: ft.role, boss: ft.boss === true, hp: f.hp, maxHp: f.maxHp, distance: distance(hero.pos, f.pos), taunts: pull?.id === f.id, on: f.id === foe.id };
    }),
    // The party stands in frames only when the commander has aid to give.
    friends: choices.some((x) => x.aim === 'aid')
      ? friends.map((f) => {
          const face = unitFace(f);
          return { id: f.id, name: f.name, you: f.id === hero.id, hp: f.hp, maxHp: f.maxHp, distance: distance(hero.pos, f.pos), on: f.id === friend.id, face: portrait(face.picture, { w: 44, h: 44, zoom: 1.9, head: 0.46, round: true, name: f.name, classId: face.classId, decorative: true }) };
        })
      : [],
    friend: { name: friend.name, you: friend.id === hero.id },
    facing,
    over,
    stunned: hero.statuses.some((x) => x.kind === 'stun'),
    ...(c.last ? { last: c.last } : {}),
    ...(c.last?.pulledTo && getUnit(game, c.last.pulledTo) ? { pulledName: getUnit(game, c.last.pulledTo)!.name } : {}),
    ...(c.fresh ? { fresh: true } : {}),
    ...(c.slot !== undefined ? { slot: c.slot } : {}),
    ...(c.reading ? { reading: true } : {}),
    ...(c.lastName ? { lastName: c.lastName } : {}),
    ...(c.lastFriend ? { lastFriend: c.lastFriend } : {}),
    ...(c.lines ? { reportLines: c.lines } : {}),
    ...(next ? { next: { id: next.id, name: next.name } } : {}),
    ...(pull && pull.id !== foe.id && facing ? { tauntedBy: pull.name } : {}),
  };
  // The strike plays once, on the render that follows the choice.
  c.fresh = false;
  return viewClash(scene);
}

/** The name of the player who commands a unit, for the line under the orders. */
function commanderOf(u: Unit): string {
  const d = app.duel;
  if (d?.band && app.band) return app.band.game.nm[warbandSeat(d.band.battle, d.state, u) ?? 0] ?? 'your partner';
  return d?.players[d.turn === 0 ? 1 : 0].name ?? 'your partner';
}

/** By post: what sealing does on this turn, said above the seal button. */
function postNote(): string {
  const d = app.duel;
  if (d?.band && app.band) {
    const g = app.band.game;
    const sealed = g.nm.filter((_, i) => g.q[String(i)] && i !== app.band!.seat);
    return `<p class="notice">${esc(`Seal your orders for turn ${d.state.turn}. ${sealed.length ? `${sealed.join(' and ')} ${sealed.length === 1 ? 'has' : 'have'} sealed already. ` : ''}The game then shows who is still to seal and gives you the link to post.`)}</p>`;
  }
  if (!d?.post) return '';
  const other = d.players[d.turn === 0 ? 1 : 0].name;
  return `<p class="notice">${esc(d.post.game.q ? `${other}'s orders for this turn are sealed and waiting. Seal yours and the turn resolves here.` : `Seal your orders for turn ${d.state.turn}. The game then gives you a link to send to ${other}.`)}</p>`;
}

/** Spy tokens: the control to spend one, and what the spies have reported this turn. */
function viewSpies(game: GameState): string {
  const total = app.mission?.spyTokens ?? 0;
  if (!total) return '';
  const left = spiesLeft();
  const reports = app.spies
    .filter((x) => x.turn === game.turn)
    .map((x) => spyReport(game, x.unitId))
    .filter(Boolean)
    .map((r) => `<p class="spy-line"><strong>A whisper from the court:</strong> ${esc(r)}</p>`)
    .join('');
  return `<div style="margin:10px 0">
    <p style="margin:0 0 6px"><strong>Spies:</strong> ${left} of ${total} tokens left.</p>
    ${reports}
    ${app.spying ? `<p class="pred" role="status">Tap an enemy you can see. Its order for this turn will be read.</p>` : ''}
    <button class="small" data-action="spy-arm" aria-pressed="${app.spying}" ${left ? '' : 'disabled'}>Read an enemy order</button>
  </div>`;
}

function viewReport(game: GameState, r: Report): string {
  const done = game.outcome !== 'ongoing';
  return `<div class="overlay mg-report" role="dialog" aria-modal="true" aria-label="Turn report"><div class="mg-report-sheet">
    <div class="dispatch report mg-report-body" tabindex="0">
      <div class="head"><span>TURN REPORT No. ${r.turn}</span><span>${esc(app.mission?.title ?? '')}</span></div>
      <div>Commander: ${esc(app.practice ? heroName() : styled(activeProfile()))}, ${esc(calling(listenerSheet()))}</div>
      <div class="rule"></div>
      <p><em>${esc(r.opener)}</em></p>
      <ol>${r.lines.map((l) => `<li>${l}</li>`).join('')}</ol>
      ${r.aside ? `<p class="aside"><strong>In the margin, in the Chronicler's hand:</strong> ${esc(r.aside)}</p>` : ''}
      <div class="rule"></div>
      <p>Signed, the Chronicler.</p>
    </div>
    <div class="mg-dock mg-report-dock"><button class="mg-btn mg-btn--ghost mg-btn--fit" data-action="close-report-top">See the map</button><button class="mg-btn mg-btn--primary" data-action="close-report">${done ? 'Read the debrief' : `Orders for turn ${game.turn}`}</button></div>
  </div></div>`;
}

/** Setup for pass and play, and for a duel or co-op battle by post: a commander and companions for each player on this device. */
function viewDuelSetup(): string {
  const setup = app.duelSetup;
  if (!setup) return viewTitle();
  const mode = setup.mode;
  const size = setupSize();
  const seats: (0 | 1)[] = mode === 'local' ? [0, 1] : [setupSeat()];
  const saved = slots().slots.map((p, i) => (p ? { id: `${SLOT}${i}`, label: `${p.sheet.name}, ${calling(p.sheet)}, level ${levelOf(p.sheet)}` } : undefined)).filter((x) => !!x);
  const ready = gameData.classes.filter((c) => c.available).map((c) => ({ id: `${READY}${c.id}`, label: `Ready ${c.name}` }));
  // The family stand first. A save on this device that carries the first seat's name is that seat.
  const raceName = (id: string): string => raceOf(gameData, id)?.name ?? '';
  const className = (id: string): string => gameData.classes.find((c) => c.id === id)?.name ?? '';
  const family = castSeats()
    .filter((c) => !!c.calling)
    .map((c) => (c.saved ? { id: `${SLOT}${slots().active}`, label: `${c.name}, ${calling(c.saved)}, level ${levelOf(c.saved)}`, who: c.id, name: c.name, change: undefined } : { id: `${CAST}${c.id}`, label: `${c.name}, ${raceName(c.calling!.raceId)} ${className(c.calling!.classId)}`, who: c.id, name: c.name, change: c.fixed ? undefined : c.companion }));
  const others = saved.filter((h) => !family.some((f) => f.id === h.id)).map((h) => ({ ...h, name: '' }));
  const classes = ready.map((h) => ({ ...h, name: '' }));
  // One of each on a side: the partner's commander and companion in co-op, and the other player's commander on a shared device.
  const partner = mode === 'coop' ? setup.join?.pl[0] : undefined;
  const heldBy = (i: 0 | 1): Set<string> => {
    const out = new Set<string>();
    if (partner) for (const n of [partner.n, ...partner.p.map((t) => baseContent.templates[t]?.name ?? t)]) out.add(n.toLowerCase());
    if (mode === 'local') {
      const other = family.find((f) => f.id === setup.heroes[i === 0 ? 1 : 0]);
      if (other) out.add(other.name.toLowerCase());
    }
    return out;
  };
  const panel = (i: 0 | 1): string => {
    const full = size > 1 && setup.parties[i].length >= size;
    const held = heldBy(i);
    const me = family.find((f) => f.id === setup.heroes[i]);
    return `<div class="panel"><h3>${mode !== 'local' ? 'Your party' : i === 0 ? 'Player one' : 'Player two'}</h3>
      <p><strong>Commander.</strong></p>
      <div class="row wrap" role="group" aria-label="Commander for player ${i + 1}">${[...family, ...others, ...classes]
        .map((h) => `<button class="small" data-action="duel-hero" data-p="${i}" data-id="${esc(h.id)}" aria-pressed="${setup.heroes[i] === h.id}"${h.name && held.has(h.name.toLowerCase()) ? ' disabled' : ''}>${esc(h.label)}</button>`)
        .join('')}</div>${me?.change && !musterLocked() ? `<p style="margin:8px 0 0"><button class="mg-link" data-action="band-calling" data-id="${esc(me.change)}">Change this calling</button></p>` : ''}
      <p><strong>${size === 1 ? 'Companion.</strong> Pick one.' : `Companions.</strong> Pick three. ${setup.parties[i].length} of ${size} chosen.`}</p>
      <div class="row wrap" role="group" aria-label="Companions for player ${i + 1}">${fieldRoster()
        .map((c) => {
          const on = setup.parties[i].includes(c.templateId);
          const t = fieldBase().templates[c.templateId];
          const commanding = setup.heroes[i] === `${CAST}${c.templateId}` || me?.who === c.templateId || (mode === 'coop' && (partner?.c?.id === c.templateId || !!partner?.p.includes(c.templateId)));
          return `<button class="small" data-action="duel-mate" data-p="${i}" data-id="${esc(c.templateId)}" aria-pressed="${on}" ${(!on && full) || commanding ? 'disabled' : ''}>${esc(t?.name ?? c.templateId)} <span class="muted">(${esc(t?.role ?? '')})</span></button>`;
        })
        .join('')}</div>${waitingNote() ? `<p class="muted waiting-note">${esc(waitingNote())}</p>` : ''}</div>`;
  };
  const ok = seats.every((i) => !!duellist(i) && setup.parties[i].length === size);
  const from = setup.join?.pl[0]?.n ?? '';
  const mission = missions.find((m) => m.id === setup.missionId);
  const open = activeProfile();
  const title = mode === 'local' ? 'Pass and play' : mode === 'duel' ? (setup.join ? `${from} challenges you to a duel` : 'A duel by post') : setup.join ? `${from} asks you to share a command` : 'Co-op by post';
  const intro =
    mode === 'local'
      ? "Two commanders share this device. Each seals orders in turn, out of the other's sight. Then both sets of orders meet on the field."
      : mode === 'duel'
        ? setup.join
          ? `Pick your commander and three companions. Then seal your orders for the first turn and send the link back to ${from}.`
          : 'Pick your commander and three companions. The game gives you a link to send. Your rival picks a party, seals the first turn and sends a link back.'
        : setup.join
          ? `The mission is ${mission?.title ?? 'chosen'}, on ${setup.join.d ?? 'easy'}. You and ${from} each command a commander and one companion. Pick yours.`
          : 'You and a partner each bring a commander and one companion against a mission the computer leads. Pick yours, pick the mission, and send the link.';
  const levels =
    mode === 'coop'
      ? `<div class="panel"><h3>The mission</h3>${
          setup.join
            ? `<p><strong>${esc(mission?.title ?? '')}</strong>, ${esc(setup.join.d ?? 'easy')}.</p>`
            : `<div class="row wrap" role="group" aria-label="Mission">${missions
                .filter((m) => m.order === 1 || missionOpen(open, m))
                .map((m) => `<button class="small" data-action="post-mission" data-id="${esc(m.id)}" aria-pressed="${setup.missionId === m.id}">${m.order}. ${esc(m.title)}</button>`)
                .join('')}</div>${difficultyRow(true)}`
        }<p class="muted">A ready commander arrives at the mission's level. The enemy musters a little stronger for two commanders.</p></div>`
      : `<div class="panel"><h3>Ready commanders fight at level</h3><div class="row" role="group" aria-label="Level for ready commanders">${[1, 10, 20]
          .map((l) => `<button class="small" data-action="duel-level" data-value="${l}" aria-pressed="${setup.level === l}">Level ${l}</button>`)
          .join('')}</div><p class="muted">A saved commander fights at its own level. Companions on both sides fight at the higher of the two.</p></div>`;
  const go = mode === 'local' ? 'Begin the duel' : setup.join ? 'Take the field' : mode === 'coop' ? 'Make the link' : 'Seal the challenge';
  const editor = app.muster?.open ? companyView().editor : undefined;
  return `<section class="screen narrow"><h2>${esc(title)}</h2>
    <p>${esc(intro)}</p>
    ${levels}
    ${seats.map(panel).join('')}
    <p class="muted">${mode === 'coop' ? 'A co-op win gives experience, the gear the enemy drops and one piece of warband spoils that no solo battle gives. It gives no score.' : 'A duel gives no experience, no score and no gear.'}</p>
    <div class="row" style="margin-top:14px"><button class="primary" data-action="duel-start" ${ok ? '' : 'disabled'}>${go}</button><button data-action="${mode === 'local' ? 'title' : 'post'}">Back</button></div>
  </section>${editor ? companyEditor(editor) : ''}`;
}

/** The screen between two players. It shows nothing of the field. */
function viewHandover(): string {
  const d = app.duel;
  if (!d) return viewTitle();
  const name = d.players[d.turn].name;
  const other = d.players[d.turn === 0 ? 1 : 0].name;
  const waiting = d.reports[d.turn] ? 'A turn report is waiting for you.' : d.state.turn === 1 && !d.sealed ? 'The duel begins with your orders.' : `${other} has sealed orders. Now seal yours.`;
  return `<section class="screen title-screen">${crest()}
    <h1>Pass the device to ${esc(name)}</h1>
    <p>${esc(other)}, look away now.</p>
    <p class="muted">Turn ${d.state.turn} of ${d.state.maxTurns}. ${esc(waiting)}</p>
    <div class="stack"><button class="primary" data-action="duel-ready">I am ${esc(name)}. Show me the field</button><button class="ghost" data-action="menu">Leave the duel</button></div>
  </section>`;
}

/**
 * A battle fought together has ended on this device: pay this device's own saved commander, once for the game.
 * A win pays experience, the gear the defeated dropped and one piece of warband spoils. A defeat pays a little experience.
 */
function payCoop(): void {
  const d = app.duel;
  const mission = app.mission;
  if (!d || !mission || d.state.outcome === 'ongoing') return;
  const game = d.band && app.band ? { key: coopKey('w', app.band.game.id), seat: app.band.seat, players: app.band.game.n } : d.post?.kind === 'coop' ? { key: coopKey('c', d.post.game.s), seat: d.turn, players: 2 } : undefined;
  if (!game || app.coopPaid?.key === game.key) return;
  const p = activeProfile();
  if (!p) {
    app.coopPaid = { key: game.key, state: 'no-commander' };
    return;
  }
  const paid = awardCoop(gameData, content, p, { ...game, mission, state: d.state, now: Date.now() });
  if (!paid) {
    app.coopPaid = { key: game.key, name: p.sheet.name, state: 'already' };
    return;
  }
  writeProfile(slots().active, paid.profile);
  app.coopPaid = { key: game.key, name: p.sheet.name, award: paid.award, state: 'paid' };
}

/** What the battle paid, on the end screen of a co-op battle. */
function viewCoopSpoils(): string {
  const c = app.coopPaid;
  if (!c) return '';
  if (c.state === 'no-commander') return `<div class="coop-spoils"><h3>Your spoils</h3><p>This device has no saved commander to carry them home. Make one on the main menu, and the next battle fought together pays experience and gear.</p></div>`;
  if (c.state === 'already' || !c.award) return `<div class="coop-spoils"><h3>Your spoils</h3><p>This battle has already paid ${esc(c.name ?? 'your commander')}. A game pays once.</p></div>`;
  const a = c.award;
  const name = esc(c.name ?? 'Your commander');
  const xp = `<p><strong>${name}</strong> gains ${a.xp.gained} experience${a.xp.after > a.xp.before ? ` and reaches level ${a.xp.after}` : ''}.${a.won ? '' : ' A lost field still teaches.'}</p>`;
  const drops = a.drops.length
    ? `<h3>Dropped gear</h3><ul class="plain drops">${a.drops
        .map((x) => `<li>${mountPicture(x.id, 'thumb')}${gearLine(x.id, x.tier)}<br><span class="gear-kind">Dropped by ${esc(x.from)}${x.boss ? ', a boss' : ''}. ${esc(COMPARE_WORDS[x.status])}${x.status === 'new' || x.status === 'better' ? ' Kept.' : ''}</span></li>`)
        .join('')}</ul>`
    : '';
  const item = a.prize ? gearOf(gameData, a.prize.id) : undefined;
  const prize =
    a.prize && item
      ? `<h3>Warband spoils</h3><ul class="plain drops"><li class="coop-prize">${gearLine(a.prize.id, a.prize.tier)}<br><em>${esc(item.desc)}</em><br><span class="gear-kind">Only a battle fought together gives this. ${esc(COMPARE_WORDS[a.prize.status])}${a.prize.status === 'new' || a.prize.status === 'better' ? ' Kept.' : ''}</span></li></ul>`
      : '';
  return `<div class="coop-spoils"><h3>Your spoils</h3>${xp}${drops}${prize}${a.won ? '<p class="gear-kind">Each player keeps their own. Find the gear on your commander\'s sheet.</p>' : ''}</div>`;
}

function viewBandEnd(d: NonNullable<App['duel']>): string {
  const b = app.band;
  const battle = d.band?.battle;
  if (!b || !battle) return viewTitle();
  const won = d.state.outcome === 'victory';
  const many = b.game.n > 2;
  const commander = (i: number): Unit | undefined => d.state.units.find((u) => u.side === 'player' && u.isHero && !u.decoy && warbandSeat(battle, d.state, u) === i);
  const fell = b.game.nm.filter((_, i) => { const c = commander(i); return !c || !isActive(c); });
  const line = fill(
    pick(won && fell.length ? chronicler.coop.wonLosses : won ? (many ? chronicler.coop.wonMany : chronicler.coop.won) : many ? chronicler.coop.lostMany : chronicler.coop.lost, d.state.seed),
    { count: ['Two', 'Two', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][b.game.n] ?? 'Ten', fallen: nameList(fell) },
  );
  const standing = (side: 'player' | 'enemy'): number => d.state.units.filter((u) => u.side === side && u.state === 'active' && !u.decoy).length;
  const rows = b.game.nm
    .map((name, i) => {
      const c = commander(i);
      return `<tr><td>${esc(name)}</td><td>${c && isActive(c) ? `standing, ${c.hp} HP` : 'fallen'}</td></tr>`;
    })
    .join('');
  return `<section class="screen"><div class="dispatch">
    ${postmark()}
    <p class="chapter">Co-op by post, ${b.game.n} players. ${esc(app.mission?.title ?? '')}</p>
    <h1>${won ? 'The field is won' : 'The field is lost'}</h1>
    ${speaker(won && !fell.length ? 'head-wry' : 'head-stern')}
    <p>${esc(line)}</p>
    <table class="score-table">
      <tr><td>Turns fought</td><td>${d.state.turn - 1}</td></tr>
      ${rows}
      <tr><td>The enemy: still standing</td><td>${standing('enemy')}</td></tr>
    </table>
    ${viewCoopSpoils()}
  </div>
  ${shareBox({ title: 'Send the result to the others', about: 'Post this link to the group so every device shows the end of the battle.', link: linkFor(bandCode()), code: bandCode(), ...(app.post?.copied ? { copied: app.post.copied } : {}), canShare: typeof navigator.share === 'function' })}
  <div class="row" style="margin-top:14px"><button data-action="band-new">Start a new warband game</button><button data-action="menu">Main menu</button></div>
  </section>`;
}

function viewDuelEnd(): string {
  const d = app.duel;
  if (!d) return viewTitle();
  if (d.band) return viewBandEnd(d);
  const post = d.post;
  const coop = post?.kind === 'coop';
  const result = duelResult(d.state);
  const won = d.state.outcome === 'victory';
  const standing = (side: 'player' | 'enemy'): number => d.state.units.filter((u) => u.side === side && u.state === 'active' && !u.decoy).length;
  const headline = coop ? (won ? 'The field is won' : 'The field is lost') : result === 'draw' || !result ? 'The duel is drawn' : `${d.players[result === 'first' ? 0 : 1].name} holds the green`;
  const line = coop ? pick(won ? chronicler.coop.won : chronicler.coop.lost, d.state.seed) : pick(result === 'draw' || !result ? chronicler.duel.drawn : chronicler.duel.won, d.state.seed);
  const other = d.players[d.turn === 0 ? 1 : 0].name;
  const buttons = post
    ? `${post.unsent ? `<button class="primary" data-action="post-result">Send the result to ${esc(other)}</button>` : ''}<button class="${post.unsent ? '' : 'primary'}" data-action="menu">Main menu</button>`
    : `<button class="primary" data-action="duel-start">Fight again</button><button data-action="duel-setup" data-keep="1">Change commanders</button><button data-action="menu">Main menu</button>`;
  return `<section class="screen"><div class="dispatch">
    ${postmark()}
    <p class="chapter">${post ? (coop ? 'Co-op by post' : 'A duel by post') : 'Pass and play'}. ${esc(app.mission?.title ?? duelMission.title)}</p>
    <h1>${esc(headline)}</h1>
    ${speaker(coop && !won ? 'head-stern' : 'head-wry')}
    <p>${esc(line)}</p>
    <table class="score-table">
      <tr><td>Turns fought</td><td>${d.state.turn - 1}</td></tr>
      ${
        coop
          ? `<tr><td>${esc(d.players[0].name)} and ${esc(d.players[1].name)}: still standing</td><td>${standing('player')}</td></tr><tr><td>The enemy: still standing</td><td>${standing('enemy')}</td></tr>`
          : `<tr><td>${esc(d.players[0].name)}: still standing</td><td>${standing('player')}</td></tr><tr><td>${esc(d.players[1].name)}: still standing</td><td>${standing('enemy')}</td></tr>`
      }
    </table>
    ${coop ? viewCoopSpoils() : ''}
    ${post?.unsent ? `<p class="muted" style="color:#6b5330">${esc(other)} has not seen the last turn yet. Send the result so their game shows it.</p>` : ''}
    <div class="row" style="margin-top:10px">${buttons}</div>
  </div></section>`;
}

/** The turn reports of a battle the bot fought for the commander, one fold per turn. */
function viewPost(): string {
  const post = app.post ?? {};
  const out = post.out;
  const link = out ? linkFor(out.code) : '';
  const sending = out
    ? `<div class="mg-card mg-send"><h2 class="mg-h3">${esc(out.title)}</h2>
      <p>${esc(out.about)}</p>
      <label for="post-link"><strong>Link.</strong> Send it by message or email.</label>
      <textarea id="post-link" class="code-box" readonly rows="3">${esc(link)}</textarea>
      ${link.length > 2000 ? `<p class="muted">This link is long. If a messaging app cuts it short, send the code instead.</p>` : ''}
      <label for="post-code"><strong>Code.</strong> The same thing as text, for pasting into the box below on another device.</label>
      <textarea id="post-code" class="code-box" readonly rows="3">${esc(out.code)}</textarea>
      ${post.copied ? `<p class="notice" role="status">${esc(post.copied)}</p>` : ''}
      <div class="row"><button class="primary" data-action="post-copy" data-what="link">Copy the link</button><button data-action="post-copy" data-what="code">Copy the code</button>${typeof navigator.share === 'function' ? `<button data-action="post-send">Send</button>` : ''}</div>
    </div>`
    : '';
  return viewTogether({
    sending,
    resume: !!app.band,
    msg: post.msg,
    ok: post.ok,
    full: post.full,
    online: onlineOn() ? viewOnline(onlineView()) : '',
    games: viewBandList(bandGames(), app.band?.game.id),
  });
}

function viewDispatch(): string {
  const d = thisWeek();
  const p = activeProfile();
  if (!d) return viewTitle();
  const rows = weekBoard(allScores(), d.week);
  const top = rows[0];
  const n = Number(d.week.slice(6));
  const vars = { ...chroniclerVars(), mission: d.mission.title, leader: top?.name ?? '', score: String(top?.total ?? 0) };
  const board = rows.length
    ? `<table class="hall-table"><tbody>${rows
        .map(
          (s, i) =>
            `<tr><td>${i + 1}</td><td><strong>${esc(s.name)}</strong><br><span class="muted">${esc(gameData.classes.find((c) => c.id === s.className)?.name ?? s.className)}, level ${s.level}.${s.shared ? ' By score code.' : ''}</span></td><td class="num">${s.total}</td><td>${
              s.shared ? '' : `<button class="small" data-action="hall-share" data-id="${s.seed}|${s.total}|${esc(s.missionId)}" data-name="${esc(s.name)}">Share</button>`
            }</td></tr>`,
        )
        .join('')}</tbody></table>`
    : `<p class="muted">No score posted yet.</p>`;
  const busy = !!loadBattle();
  return `<section class="screen narrow"><h2>The Weekly Dispatch</h2>
    <p class="muted">${esc(`Week ${n} of ${d.week.slice(0, 4)}`)}. A new battle arrives each Monday.</p>
    <div class="panel">${chroniclerImg('props')}${speaker()}
      <p>${esc(fill(pick(chronicler.dispatch.announce, n), vars))}</p>
      <p>${esc(fill(pick(top ? chronicler.dispatch.leader : chronicler.dispatch.empty, n), vars))}</p>
    </div>
    <div class="panel"><h3>${esc(d.mission.title)}</h3>
      <p>One battle, the same for everyone: the same field, the same enemy, the same luck. Normal difficulty. The enemy musters at your commander's level.</p>
      <p>The best score of the week wins. Fight it as often as you like. It gives no experience and no gear, and a battle left unfinished is not kept.</p>
      <div class="row"><button class="primary" data-action="dispatch-start" ${p && !busy ? '' : 'disabled'}>Take the field</button></div>
      ${!p ? `<p class="muted">Create a commander first.</p>` : busy ? `<p class="muted">Finish or leave your battle in progress first.</p>` : ''}
    </div>
    <div class="panel"><h3>This week's board</h3>${board}
      <p class="muted">Scores from other devices arrive by score code. Press Share beside your score and send it to the family.</p>
    </div>
    <div class="row" style="margin-top:14px"><button data-action="post">Open a score code</button><button data-action="title">Back</button></div>
  </section>`;
}

function viewSimulated(): string {
  const game = app.game;
  const m = app.mission;
  const reports = app.simReports ?? [];
  if (!game || !m) return viewTitle();
  const won = game.outcome === 'victory';
  return `<section class="screen"><div class="dispatch report">
    ${postmark()}
    <p class="chapter">Simulated battle. ${esc(chapterLine(m))}</p>
    <h1>${esc(m.title)}</h1>
    ${speaker(won ? 'head-wry' : 'head-stern')}
    <p>${esc(fill(pick(chronicler.simulated, game.seed), chroniclerVars()))}</p>
    <p><strong>${won ? 'Victory' : 'Defeat'} in ${game.turn - 1} turn${game.turn - 1 === 1 ? '' : 's'}.</strong> Open a turn to read its report.</p>
    ${reports
      .map(
        (r, i) => `<details class="sim-turn" ${i === reports.length - 1 ? 'open' : ''}><summary>Turn report No. ${r.turn}</summary>
      <p><em>${esc(r.opener)}</em></p>
      <ol>${r.lines.map((l) => `<li>${l}</li>`).join('')}</ol>
      ${r.aside ? `<p class="aside"><strong>In the margin, in the Chronicler's hand:</strong> ${esc(r.aside)}</p>` : ''}</details>`,
      )
      .join('')}
    <div class="row" style="margin-top:12px"><button class="primary" data-action="sim-debrief">Read the debrief</button></div>
  </div></section>`;
}

function rating(art: number): string {
  if (art >= 270) return 'Masterly';
  if (art >= 210) return 'Sound';
  if (art >= 140) return 'Fair';
  return 'Rough';
}

function viewDebrief(): string {
  const game = app.game;
  const m = app.mission;
  if (!game || !m) return viewTitle();
  const won = game.outcome === 'victory';
  if (app.practice) {
    return `<section class="screen"><div class="dispatch">
      ${postmark()}
      <p class="chapter">Tutorial</p>
      <h1>${won ? 'Lesson complete' : 'Run it again'}</h1>
      <p>${esc(won ? m.debrief.win : m.debrief.loss)}</p>
      ${speaker(won ? 'head-wry' : 'head-stern')}
      <p>${esc(won ? say('tutorialEnd') : fill(pick(chronicler.loss), chroniclerVars()))}</p>
      <p class="muted" style="color:#6b5330">Practice battles give no experience and no score.</p>
      <div class="row"><button class="${won ? '' : 'primary'}" data-action="retry">Run the drill again</button><button class="${won ? 'primary' : ''}" data-action="title">Main menu</button></div>
    </div></section>`;
  }
  const s = app.score ?? scoreBattle(m, game, !!app.simulated, wagerBonus(m, game));
  const vars = chroniclerVars();
  const xp = app.xp;
  const profile = activeProfile();
  const pending = profile ? pendingTalents(gameData, profile.sheet) : [];
  // At level 10 and at level 20 the hero's look changes. The new page shows once, before the debrief. One tap puts it away.
  const newTier = xp && profile && tierForLevel(xp.after) !== tierForLevel(xp.before) ? tierForLevel(xp.after) : undefined;
  if (xp && profile && newTier && newTier !== 't1' && app.tierSeen !== newTier) {
    const page = viewNewLook(profile, tierForLevel(xp.before), newTier, xp.before);
    if (page) return page;
  }
  const xpLine = xp
    ? `<p><strong>Experience:</strong> +${xp.gained}.${xp.after > xp.before ? ` ${esc(heroName())} rises from level ${xp.before} to level ${xp.after}.` : ` Level ${xp.after}.`}${profile && needsSpec(gameData, profile.sheet) ? ` ${esc(heroName())} has reached level 10. It is time to choose a specialisation.` : pending.length ? ' A talent point is waiting.' : ''}</p>`
    : '';
  // The Chronicler's memory: the line follows how the battle was won.
  const turn = game.seed + game.turn;
  const wager = gambitById(app.gambit);
  const lineStyle = xp?.style ?? (game.stats.playerLosses > 0 ? 'costly' : 'clean');
  const line = !won ? pick(chronicler.loss, turn) : pick(chronicler.wins[lineStyle], turn);
  const count = xp?.style ? (profile?.styles?.[xp.style] ?? 0) : 0;
  const memory =
    won && xp?.style
      ? `<p><strong>How you won:</strong> by ${esc(STYLE_NAMES[xp.style])}.${count >= 2 ? ` ${esc(fill(chronicler.pattern[xp.style] ?? '', { ...vars, count: String(count) }))}` : ''}</p>${
          xp.styleTitle ? `<p><strong>New title:</strong> ${esc(fill(chronicler.styleTitle, { ...vars, title: xp.styleTitle }))}</p>` : ''
        }`
      : '';
  const voice = winLine(VOICES, game);
  const dungeon = isDungeon(m.id);
  const meter = (label: string, value: number, of: number): string =>
    `<tr><td>${label}<div class="mg-meter" aria-hidden="true"><div class="mg-meter-fill" style="width:${Math.max(0, Math.min(100, Math.round((100 * value) / of)))}%"></div></div></td><td>${value} / ${of}</td></tr>`;
  // A mount that comes with a level is given whether the battle was won or lost.
  const extras = `${won && !app.dispatch ? viewJoined() : ''}${app.dispatch ? '' : viewBred()}${won && !app.dispatch ? `${viewRareEarned()}${viewTamed()}${viewDrops()}` : ''}`;
  const last = won && !app.dispatch && isLastMission(m);
  const finale =
    won && !app.dispatch && m.id === missions[missions.length - 1]?.id && !isLastMission(m)
      ? `<div class="mg-paper dispatch">${speaker()}<p class="mg-paper-p">${esc(say('secondFinale'))}</p></div>`
      : last
        ? `<div class="mg-paper dispatch">${speaker('figure')}<p class="mg-paper-p">${esc(say('finale'))}</p><p class="mg-paper-p">${esc(fill(chronicler.letterHandover, vars))}</p></div>${bigButton('letter', 'Open the letter', '', { fit: true })}`
        : '';
  // The dock holds the way on. Everything else is a quieter button above it.
  const grow = profile && needsSpec(gameData, profile.sheet) ? 'Choose a specialisation' : pending.length ? 'Choose a talent' : '';
  const again = `<button class="mg-btn mg-btn--ghost mg-btn--fit" data-action="${dungeon ? 'dungeons' : 'retry'}">${dungeon ? 'The dungeons' : 'Fight it again'}</button>`;
  const home = `<button class="mg-btn mg-btn--ghost mg-btn--fit" data-action="title">Main menu</button>`;
  const share = won && app.lastScore ? `<button class="mg-btn mg-btn--ghost mg-btn--fit" data-action="score-share" aria-label="Share this score">${icon('share', 20)}Share</button>` : '';
  const primary = grow
    ? `<button class="mg-btn mg-btn--primary" data-action="sheet">${grow}</button>`
    : !won
      ? `<button class="mg-btn mg-btn--primary" data-action="${dungeon ? 'dungeons' : 'retry'}">${dungeon ? 'The dungeons' : 'Fight it again'}</button>`
      : `<button class="mg-btn mg-btn--primary" data-action="${dungeon ? 'dungeons' : 'title'}">Continue</button>`;
  const more = [
    grow || won ? (dungeon && won && !grow ? '' : again) : '',
    isSkirmish(m.id) ? `<button class="mg-btn mg-btn--ghost mg-btn--fit" data-action="skirmish">A new skirmish</button>` : '',
    app.dispatch ? `<button class="mg-btn mg-btn--ghost mg-btn--fit" data-action="dispatch">The week's board</button>` : '',
    grow || !won || dungeon ? home : '',
  ].join('');
  return `<section class="mg-screen mg-debrief">
    <header class="mg-debrief-head">
      <p class="mg-label chapter">Debrief. ${esc(chapterLine(m))}</p>
      <h1 class="mg-h1">${won ? 'Victory' : 'Defeat'}</h1>
      <p class="mg-debrief-score" aria-label="Score ${s.total}">${s.total.toLocaleString('en-GB')}</p>
      <p class="mg-debrief-line">${esc(fill(line, vars))}</p>
    </header>
    <main class="mg-body">
      <section class="mg-card mg-debrief-card">
        <table class="score-table">
          ${meter('Outcome', s.outcome, 400)}
          ${meter('Economy', s.economy, 300)}
          ${meter(`Art of war (${esc(m.chapterTitle)}): ${rating(s.art)}`, s.art, 300)}
          <tr><td>Difficulty: ${esc(app.difficulty)}</td><td>x ${s.multiplier}</td></tr>
          ${s.simulated ? `<tr><td>Simulated battle</td><td>x 0.5</td></tr>` : ''}
          ${wager ? `<tr><td>Wager (${esc(wager.name)})</td><td>${s.gambit > 0 ? `+ ${s.gambit}` : 'lost'}</td></tr>` : ''}
          <tr class="is-total"><td><strong>Score</strong></td><td><strong>${s.total}</strong></td></tr>
        </table>
        <p class="mg-small">Turns: ${game.turn - 1}. Losses: ${game.stats.playerLosses}. Enemies surrendered: ${game.stats.enemySurrendered}. Attacks that found their mark: ${game.stats.attacksLanded} of ${game.stats.attacksOrdered}.</p>
      </section>
      <div class="mg-paper dispatch mg-debrief-paper">
        ${speaker(!won || lineStyle === 'costly' ? 'head-stern' : 'head-wry')}
        <p>${esc(won ? m.debrief.win : m.debrief.loss)}</p>
        ${voice ? `<p class="voice">${esc(voice.name)}: "${esc(voice.line)}"</p>` : ''}
        ${app.dispatch ? `<p><strong>The Weekly Dispatch, ${esc(weekWords(app.dispatch))}.</strong> ${won ? "The score stands on the week's board." : 'Only a win goes on the board. The same field waits for another try.'}</p>` : won && (!dungeon || app.delve?.cleared !== undefined) ? `<p><strong>Title earned:</strong> ${esc(heroName())} ${esc(m.honour)}</p>` : ''}
        ${viewDelveEnd()}
        ${memory}
        ${wager ? `<p><strong>The wager:</strong> ${esc(fill(pick(s.gambit > 0 ? chronicler.gambitWon : chronicler.gambitLost, turn), vars))}</p>` : ''}
        ${xpLine}
      </div>
      ${extras ? `<div class="mg-paper dispatch mg-debrief-paper">${extras}</div>` : ''}
      ${won && !app.dispatch ? viewSpoils(profile) : ''}
      ${finale}
      ${more ? `<nav class="mg-debrief-more">${more}</nav>` : ''}
    </main>
    ${dock(`${share}${primary}`)}
  </section>`;
}

/** Level 10 and level 20: the hero's new figure on a stage, with the old one in a small frame. */
function viewNewLook(profile: Profile, before: TierId, now: TierId, levelBefore: number): string {
  const sheet = profile.sheet;
  const pic = heroPicture(sheet, now);
  if (pic.kind !== 'art') return '';
  const old = heroTemplate(gameData, { ...sheet, xp: (Math.max(1, levelBefore) - 1) * XP_PER_LEVEL });
  const gained = heroTemplate(gameData, sheet).abilities.filter((a) => !old.abilities.some((o) => o.id === a.id));
  const fresh = gained[0];
  return `<section class="mg-screen mg-newlook">
    <main class="mg-body">
      <section class="mg-newlook-head"><p class="mg-label">Level ${now === 't3' ? 20 : 10}</p><h1 class="mg-h1">A new look</h1></section>
      <div class="mg-stage mg-newlook-stage">
        ${stageFigure(pic, 440, 6, { name: sheet.name, classId: sheet.classId, eager: true })}
        <div class="mg-stage-foot mg-newlook-before">${portrait(heroPicture(sheet, before), { w: 64, h: 80, zoom: 1.75, head: 0.4, name: sheet.name, classId: sheet.classId, decorative: true, eager: true })}<span class="mg-tag">Before</span></div>
      </div>
      <section class="mg-newlook-words"><h2 class="mg-h2">${esc(sheet.name)}, ${esc(calling(sheet))}</h2>
        <p class="mg-p">${esc(say(now === 't3' ? 'newLookT3' : 'newLookT2'))}</p></section>
      ${fresh ? `<section class="mg-card mg-newlook-card"><p class="mg-label">New ability</p><h3 class="mg-h3">${esc(fresh.name)}</h3><p class="mg-small">${esc(fresh.desc)}</p></section>` : ''}
    </main>
    ${dock(bigButton('tier-seen', 'Wear it', ''))}
  </section>`;
}

function isLastMission(m: MissionData): boolean {
  return bookOne[bookOne.length - 1]?.id === m.id;
}

function viewLetter(): string {
  const text: unknown = personal.birthdayLetter;
  return `<section class="screen"><div class="dispatch">
    ${postmark()}${envelope()}
    <p class="chapter">A letter, delivered by the Chronicler</p>
    ${speaker('figure', fill(chronicler.letterIntro, { name: heroName(), from: personal.from }))}
    ${typeof text === 'string' && text.trim() ? text.split('\n').map((p) => `<p style="font-size:20px">${esc(p)}</p>`).join('') : missingMarker('the birthday letter')}
    <div class="row"><button class="primary" data-action="title">Main menu</button></div>
  </div></section>`;
}
