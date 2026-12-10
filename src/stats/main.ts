// 漏斗页 (三角度体检 2, 1.0.88, Lucas 2026-12-10): where players stop. Only admin accounts (table admins, migration
// 0016) get rows back from funnel_stats(); everyone else sees「没有权限」. Reads what saves already record (ms_* flags,
// play_time days, review_log rows); it writes nothing.
import { cloud, initCloud, sb } from '../net/cloud';
import { loginView } from '../ui/account';
import { h } from '../ui/dom';

interface Row {
  nick: string | null;
  joined: string;
  last_seen: string | null;
  lvl: number;
  play_min: number;
  no_german: boolean;
  placed_to: number | null;
  first_q: number | null;
  lv2: number | null;
  lv3: number | null;
  lv10: number | null;
  boss1: boolean;
  days: number;
  phone_rows: number;
}

const app = document.getElementById('st-app')!;
const css = `body{font:14px/1.5 system-ui,sans-serif;margin:24px;color:#222;background:#faf8f5}table{border-collapse:collapse;margin-top:12px}td,th{border:1px solid #ddd;padding:4px 8px;text-align:left;white-space:nowrap}th{background:#f0ece6}.bar{display:flex;align-items:center;gap:8px;margin:4px 0}.bar i{display:block;height:14px;background:#d26a3c}.muted{color:#888}`;
document.head.append(h('style', css));

const day = (v: string | null) => (v ? new Date(v).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }) : '—');
const min = (v: number | null) => (v === null || v === undefined ? '—' : `${Math.round(v)} 分`);

/** The steps, each with who reached it (a placed player counts as past the levels it jumped over). */
export function steps(rows: Row[]): Array<[string, number]> {
  const has = (r: Row, lv: number, ms: number | null) => ms !== null || r.lvl >= lv;
  return [
    ['注册', rows.length],
    ['有存档', rows.filter((r) => r.lvl > 0).length],
    ['答了第一道题', rows.filter((r) => r.first_q !== null || r.lvl >= 2).length],
    ['到 2 级', rows.filter((r) => has(r, 2, r.lv2)).length],
    ['到 3 级', rows.filter((r) => has(r, 3, r.lv3)).length],
    ['到 10 级', rows.filter((r) => has(r, 10, r.lv10)).length],
    ['打赢 1 区首领', rows.filter((r) => r.boss1 || r.lvl >= 11).length],
    ['第二天又来玩', rows.filter((r) => r.days >= 2).length],
    ['用过手机复习', rows.filter((r) => r.phone_rows > 0).length],
  ];
}

function render(rows: Row[]): void {
  const st = steps(rows);
  const top = Math.max(1, st[0][1]);
  app.replaceChildren(
    h('h2', '失语纪元 · 漏斗'),
    h('p.muted', '数据来自存档里的里程碑（ms_ 标记）、每天游戏时长和手机复习记录。时间是「游戏时长到第几分钟」。定级玩家跳过的等级算到过。'),
    ...st.map(([label, n]) => h('div.bar', h('span', { style: 'width:120px' }, label), h('i', { style: `width:${Math.round((n / top) * 320)}px` }), h('b', String(n)))),
    h(
      'table',
      h('tr', ...['昵称', '注册', '最后存档', '等级', '游戏时长', '没学过', '定级到', '第一道题', '2 级', '3 级', '10 级', '首领', '玩过几天', '手机题数'].map((x) => h('th', x))),
      ...rows.map((r) =>
        h(
          'tr',
          ...[r.nick ?? '（没起名）', day(r.joined), day(r.last_seen), String(r.lvl || '—'), min(r.play_min), r.no_german ? '是' : '', r.placed_to ? `${r.placed_to} 级` : '', min(r.first_q), min(r.lv2), min(r.lv3), min(r.lv10), r.boss1 ? '✓' : '', String(r.days), String(r.phone_rows)].map((x) => h('td', x)),
        ),
      ),
    ),
  );
}

async function boot(): Promise<void> {
  await initCloud();
  if (!cloud.session) {
    const box = h('div');
    app.replaceChildren(h('p', '用管理员账号登录。'), box);
    loginView(box, () => location.reload());
    return;
  }
  const { data, error } = await sb.rpc('funnel_stats');
  if (error) {
    app.replaceChildren(h('p', /not admin/.test(error.message) ? '这个账号没有权限看漏斗页。' : `读不到数据：${error.message}（服务器可能还没跑迁移 0016）`));
    return;
  }
  render((data ?? []) as Row[]);
}

void boot();
