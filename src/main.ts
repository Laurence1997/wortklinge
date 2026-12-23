// 载入看门狗 (1.0.38, index.html): the code arrived, so the 下载太久 timers stop.
(window as unknown as { wkBooted?: () => void }).wkBooted?.();
import { applyTheme } from './ui/theme';
import { titleScene } from './ui/titleScene';
import Phaser from 'phaser';
// 德语字体: load it before the map draws its name plates (canvas text does not swap fonts later).
void document.fonts?.load('700 9px "JetBrains Mono"');
import './ui/style.css';
import './ui/ui2.css'; // UI 2.0 地图信息栏和像素皮肤 (1.0.81): its own sheet, loaded after style.css
import './ui/ui7.css'; // UI 到 7 分 (1.0.90): title, panels, feel, pixel headings
import './ui/stage.css'; // 界面减法版 (1.0.108): the fight, 归名 and the colours of der / die / das
import { checkImport, importPrompt, markSaved, newGame, replaceSave, save, saveRaw, savesBlocked, setSaveHook, type GameState } from './core/state';
import { mobileSeq } from './core/mobileReview';
import { reviewsSince } from './net/reviewLog';
import { bootConflict, cloud, cloudDown, initCloud, mustChangePassword, needsNickname, playUid, push, resolveConflict, schedulePush, serverReachable, setNickname, startOfflinePlay, storedUid, syncOnBoot, type SaveConflict } from './net/cloud';
import { takeLocal } from './net/keptSaves';
import { installRow, startOffline, watchOfflineChip } from './net/offline';
import { loginView } from './ui/account';
import { $ } from './ui/dom';
import { mountLogBox } from './ui/logbox';
import { joinWorld } from './net/social';
import { initAdvChat } from './net/advChat';
import { h } from './ui/dom';
import { Controller } from './game/controller';
import { WorldScene } from './game/WorldScene';
import { showTitle } from './ui/title';
import { iconVars } from './ui/pixelIcons';
import { titleMusic } from './game/audio';
import { hideLoading, setTip, showLoading } from './ui/loading';
import { toast } from './ui/feedback';
import { setReportVersion } from './net/report';
import { claimTab, hasStoredLogin, setTakeoverFlush } from './net/tabLock';
import { loadPassages } from './data/passages';
import { loadArticlesB1, loadArticlesB2, loadArticlesC1 } from './data/articlesB2';

import { VERSION } from './version';
import { reloadWhenCalm, watchVersion } from './net/updateCheck';
setReportVersion(VERSION);
iconVars('sound', 'lock');
// 审查 B3: the dev menu (+1 级 …) only on localhost or a dev build, never on the live site.
const dev = new URLSearchParams(location.search).has('dev') && (import.meta.env.DEV || ['localhost', '127.0.0.1'].includes(location.hostname));

function boot(state: ReturnType<typeof newGame>) {
  showLoading('正在点燃篝火…');
  const ctrl = new Controller(state, dev);
  setTakeoverFlush(() => ctrl.persist()); // a newer tab took over: write the last progress before this tab stops saving
  if (state.level >= 115) void loadArticlesB2(); // 文章群怪 from 121: its own chunk
  if (state.level >= 155) void loadArticlesC1(); // C1 文章怪 from 161
  if (state.level >= 75) void loadArticlesB1(); // B1 文章怪 (Klexikon) from 81: its own chunk
  if (state.level >= 30) void loadPassages(); // 听段 from 34: its own chunk, fetched once the player is close
  (window as unknown as { wk: Controller }).wk = ctrl; // handy for debugging in the console
  const logBox = mountLogBox();
  joinWorld(() => ({ level: ctrl.state.level, hidden: !!ctrl.state.settings.hideBoard }));
  initAdvChat(() => ctrl.state);
  window.setInterval(() => logBox.setVisible($('title').hidden), 1000);
  // 留存改版 (1.0.59): the 「今天」 card once a game day, after the phone's answers are folded in.
  const firstFold = cloud.session ? watchPhone(ctrl) : Promise.resolve();
  void firstFold.then(() => window.setTimeout(() => ctrl.todayCard(true), 1200));
  if (cloud.session && !mustChangePassword() && !state.look) window.setTimeout(() => ctrl.panels.show('account'), 2500);
  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#07040a',
    pixelArt: true,
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    scene: [],
    callbacks: {
      postBoot: (game) => {
        game.scene.add('world', WorldScene, true, { ctrl });
      },
    },
  });
}

/** 手机复习页 (游戏设计 三): fold the phone's answers into the save on start, when the window comes back, every 5 min. */
function watchPhone(ctrl: Controller): Promise<void> {
  let busy = false;
  const check = async () => {
    if (busy || savesBlocked() || document.visibilityState === 'hidden') return;
    if (ctrl.state.owner && ctrl.state.owner !== cloud.session?.user.id) return; // another account logged in: not its answers
    busy = true;
    try {
      const rows = await reviewsSince(mobileSeq(ctrl.state));
      if (rows?.length) ctrl.foldMobile(rows);
    } finally {
      busy = false;
    }
  };
  window.setInterval(check, 5 * 60_000);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void check());
  return new Promise((done) => window.setTimeout(() => void check().finally(done), 2500));
}

/** 新版本自动刷新 (1.0.30): reload into a new release between fights; on the title / login screen any time. */
function watchUpdates() {
  const wk = () => (window as unknown as { wk?: Controller }).wk;
  watchVersion({
    current: VERSION,
    when: '打完这场战斗后',
    safe: () => {
      const c = wk();
      if (!c) return true; // title or login screen: nothing to lose (typing is checked separately)
      return !c.uiBlocking() && !c.gramRun;
    },
    save: async () => {
      const c = wk();
      if (!c) return;
      c.persist();
      // Don't hold the reload for a slow line: what did not get up in time goes up after it.
      if (cloud.session) await Promise.race([push(c.state), new Promise((done) => window.setTimeout(done, 8000))]);
    },
  });
}

async function start() {
  startOffline(); // 电脑版离线 (1.0.100): the worker and the offline pack
  const claimed = hasStoredLogin() ? claimTab() : null;
  if (!dev) watchUpdates();
  setTip('正在连接云存档…');
  await initCloud();
  // 电脑版离线 (1.0.100): no network and the login can't be renewed → play the local save of the account last logged in.
  if (!cloud.session && hasStoredLogin() && (await offlineStart(claimed))) return;
  if (!cloud.session || mustChangePassword() || needsNickname()) return loginOnly();
  const id = cloud.session.user.id;
  await (claimed ?? claimTab());
  setTip('正在读取存档…');
  const local = await takeLocal(id);
  let existing = await syncOnBoot(local);
  if (bootConflict) existing = await chooseSave(bootConflict);
  if (existing && existing !== local) saveRaw(existing); // adopt the newer cloud save as-is
  if (existing) markSaved(existing); // unchanged since loading: no restamp (审查 A1)
  setSaveHook(schedulePush);
  window.addEventListener('wk-cloud-conflict', () => toast('这个角色在别的页面或电脑上有更新的进度，这里先不再上传。请刷新页面载入最新进度。', 'bad'));
  document.addEventListener('visibilitychange', () => {
    const wk = (window as unknown as { wk?: Controller }).wk;
    if (document.visibilityState === 'hidden' && wk) void push(wk.state);
  });
  afterOfflineStart();
  title(existing);
}

/** 电脑版离线: start from the local save when the login server can't be reached. False = go on as usual. */
async function offlineStart(claimed: Promise<void> | null): Promise<boolean> {
  const id = storedUid();
  if (!id) return false;
  if (navigator.onLine && (await serverReachable())) return false; // online: a dead login goes to the login page
  await (claimed ?? claimTab());
  const local = await takeLocal(id);
  if (!local) return false;
  startOfflinePlay(id);
  local.owner = id;
  markSaved(local);
  afterOfflineStart();
  title(local);
  return true;
}

/** While the cloud is out of reach: the 离线中 note, and a safe reload once the network is back. */
function afterOfflineStart(): void {
  watchOfflineChip(cloudDown);
  if (!cloudDown()) return;
  let asked = false;
  const check = async () => {
    if (asked || !navigator.onLine || !(await serverReachable())) return;
    asked = true;
    const wk = () => (window as unknown as { wk?: Controller }).wk;
    reloadWhenCalm({
      when: '打完这场战斗后',
      safe: () => {
        const c = wk();
        return !c || (!c.uiBlocking() && !c.gramRun);
      },
      save: () => wk()?.persist(),
    });
  };
  window.addEventListener('online', () => void check());
  window.setInterval(() => void check(), 30_000);
}

/** 联网后安全合并: both sides moved on since they last agreed. Nothing goes up until the player picks one. */
function chooseSave(c: SaveConflict): Promise<GameState | null> {
  hideLoading();
  const el = $('title');
  el.hidden = false;
  applyTheme(true, 1);
  const when = (t?: number) => (t ? new Date(t).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '?');
  const side = (label: string, s: SaveConflict['local']) => h('li', `${label}：${s.name} · ${s.level} 级 · 最后存档 ${when(s.savedAt)}`);
  return new Promise((done) => {
    const pick = (keep: 'local' | 'remote') => async () => {
      el.replaceChildren(h('div.box', h('p', '正在保存选择…')));
      done(await resolveConflict(keep));
    };
    el.replaceChildren(
      h(
        'div.box',
        h(
          'div.panel.login',
          h('h2', '两边都有新进度'),
          h('p', '这台电脑上有还没上传的进度（比如离线时玩的），云端也有这台电脑没见过的进度（比如在别的电脑上玩的）。存档只能留一份，请选：'),
          h('ul', side('这台电脑', c.local), side('云端', c.remote)),
          h('p.small.muted', '没选中的那份会另存一个备份在这个浏览器里，不会直接删掉。'),
          h('div.row', h('button.btn.primary', { onclick: pick('local') }, '用这台电脑的'), h('button.btn', { onclick: pick('remote') }, '用云端的')),
        ),
      ),
    );
  });
}

function loginOnly() {
  hideLoading();
  const el = $('title');
  el.hidden = false;
  applyTheme(true, 1); // 标题页跟日常区一样明亮 (Lucas 11-26)
  const inner = h('div.panel.login');
  el.replaceChildren(
    h(
      'div.box',
      titleScene(),
      h('h1', 'Wortklinge', h('small', '失 语 纪 元')),
      h('div.lore', '一夜之间，无名之物吃掉了世界的名字。', h('br'), '面包长出牙齿，街牌在低语，幸存者只能发出含混的声音。', h('br'), '你在篝火旁醒来。叫对一个名字，它就会变回原样。'),
      inner,
      installRow(),
      h('div.ver', `v${VERSION} · 请用电脑上的 Chrome 打开，开声音`),
    ),
  );
  loginView(inner, () => location.reload());
}

function title(existing: GameState | null) {
// Lucas 11-26: the title greets you by your character's name; the account nickname (排行榜) only when there is no save.
const sync = !cloud.session ? '离线模式：进度存在这台电脑，联网后自动同步' : `云存档${cloud.status === 'offline' ? '暂时连不上，先存本地，联网后自动同步' : '已同步'}`;
const account = h('div.title-account', h('p.small', `已登录 ${existing?.name ?? cloud.profile?.nickname ?? cloud.session?.user.email ?? ''} · ${sync}`), installRow());
hideLoading();
// 1.0.70 标题曲: starts with the first click or key on the title page.
titleMusic(existing?.settings.music ?? 0.5, existing?.settings.sfx ?? 0.7);
showTitle({
  account,
  existing,
  version: VERSION,
  cloudFailed: !existing && cloud.status === 'offline',
  onRetry: () => location.reload(),
  onContinue: () => boot(existing!),
  onNew: (name, origin, look) => {
    const s = newGame(name, origin);
    s.look = look;
    s.owner = playUid() ?? undefined;
    save(s, true);
    // A new character's name becomes the leaderboard / chat nickname too, so the game uses one name (Lucas 11-26).
    // If someone else already has it the old nickname stays and the account panel can change it.
    if (cloud.session && cloud.profile && cloud.profile.nickname !== name.trim())
      void setNickname(s, name).then((err) => err && toast(`排行榜昵称没改成「${name.trim()}」：${err}。可以在「账号」里改。`, 'bad'));
    boot(s);
  },
  onImport: (text) => {
    const r = checkImport(text);
    if (!r.ok) return toast(r.why);
    if (!window.confirm(importPrompt(r.s, existing))) return;
    if (!replaceSave(r.s, playUid())) return toast('没导入成：这个浏览器的存储空间不够。当前存档没有变。', 'bad');
    location.reload();
  },
});
}

void start();
