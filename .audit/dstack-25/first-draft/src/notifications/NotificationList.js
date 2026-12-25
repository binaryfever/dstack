const app = document.querySelector('#app');
const state = new URLSearchParams(location.search).get('state') || 'populated';
const now = Date.now();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const ITEMS = [
  {
    id: 'ship-1842',
    actorName: 'Shipping desk',
    body: 'Your maple board shipped.',
    createdAt: now - 3 * HOUR,
    unread: true,
  },
  {
    id: 'pay-fail',
    actorName: 'Billing',
    body: 'Payment failed for order 1842.',
    createdAt: now - 5 * HOUR,
    unread: true,
  },
  {
    id: 'review-pour',
    actorName: 'Reviews',
    body: 'How was the ceramic pour-over?',
    createdAt: now - 4 * DAY,
    unread: false,
  },
  {
    id: 'credit-8',
    actorName: 'Cedar & Co.',
    body: 'You earned $8 in store credit.',
    createdAt: now - 12 * DAY,
    unread: false,
  },
];

if (app != null) mount(app, state);

function mount(root, requested) {
  const shell = document.createElement('main');
  shell.className = 'shell';

  const header = document.createElement('header');
  header.className = 'bar';
  const title = document.createElement('h1');
  title.textContent = 'Notifications';
  const badgeSlot = document.createElement('div');
  header.append(title, badgeSlot);

  const subtitle = document.createElement('p');
  subtitle.className = 'subtitle';
  subtitle.textContent = 'Your shop inbox and recent account activity.';

  const helper = document.createElement('p');
  helper.className = 'helper';
  helper.textContent = 'Use the list below to see your notifications. Click a row to read more.';

  const actions = document.createElement('div');
  actions.className = 'actions';
  const markAll = document.createElement('button');
  markAll.type = 'button';
  markAll.textContent = 'Mark all read';
  const openInbox = document.createElement('button');
  openInbox.type = 'button';
  openInbox.textContent = 'Open inbox';
  actions.append(markAll, openInbox);

  const panel = document.createElement('section');
  panel.className = 'panel';

  shell.append(header, subtitle, helper, actions, panel);
  root.replaceChildren(shell);

  const remote = remoteFor(requested);
  paintBadge(badgeSlot, remote);
  paintPanel(panel, remote);
}

function remoteFor(requested) {
  if (requested === 'loading') return { status: 'loading' };
  if (requested === 'empty') return { status: 'ready', items: [] };
  if (requested === 'failed') return { status: 'failed' };
  return { status: 'ready', items: ITEMS };
}

function paintBadge(slot, remote) {
  slot.replaceChildren();
  if (remote.status !== 'ready') return;
  const count = remote.items.reduce((total, item) => total + (item.unread ? 1 : 0), 0);
  const text = Badge({ count });
  if (text == null) return;
  const el = document.createElement('span');
  el.className = 'badge';
  el.textContent = text;
  slot.append(el);
}

function paintPanel(panel, remote) {
  panel.replaceChildren();
  const status = remote.status === 'ready' ? (remote.items.length === 0 ? 'empty' : 'populated') : remote.status;
  const empty = paintEmpty();
  const loading = paintLoading();
  const failed = paintFailed();
  const populated = paintRows(remote.items || []);
  const slot = AsyncList({ status, empty, loading, failed, populated });
  panel.append(slot);
  panel.dataset.state = status;
}

function paintEmpty() {
  const wrap = document.createElement('div');
  wrap.className = 'empty';
  const view = EmptyState({
    illustration: 'bell',
    sentence: 'No data',
    action: null,
  });
  const sentence = document.createElement('p');
  sentence.textContent = view.sentence;
  wrap.append(sentence);
  return wrap;
}

function paintLoading() {
  const wrap = document.createElement('div');
  wrap.className = 'loading';
  for (let i = 0; i < 3; i += 1) {
    RowSkeleton();
    const row = document.createElement('div');
    row.className = 'row skeleton';
    const avatar = document.createElement('span');
    avatar.className = 'avatar skel-block';
    const copy = document.createElement('div');
    copy.className = 'copy';
    const short = document.createElement('span');
    short.className = 'skel-block line short';
    const line = document.createElement('span');
    line.className = 'skel-block line';
    copy.append(short, line);
    row.append(avatar, copy);
    wrap.append(row);
  }
  return wrap;
}

function paintFailed() {
  const wrap = document.createElement('div');
  wrap.className = 'failed';
  const sentence = document.createElement('p');
  sentence.textContent = 'The shop did not send your notifications.';
  wrap.append(sentence);
  return wrap;
}

function paintRows(items) {
  const wrap = document.createElement('div');
  const unread = items.filter((item) => item.unread);
  const read = items.filter((item) => !item.unread);
  wrap.append(band('Unread', unread), band('Earlier', read));
  return wrap;
}

function band(label, items) {
  const section = document.createElement('section');
  const heading = document.createElement('p');
  heading.className = 'band-label';
  heading.textContent = label;
  const list = document.createElement('ul');
  list.className = 'list';
  for (const item of items) list.append(paintRow(item));
  section.append(heading, list);
  return section;
}

function paintRow(item) {
  const row = document.createElement('li');
  row.className = item.unread ? 'row unread' : 'row read';
  const avatar = document.createElement('span');
  avatar.className = 'avatar';
  const face = Avatar({ name: item.actorName, src: null });
  avatar.textContent = initials(face.name);
  const copy = document.createElement('div');
  copy.className = 'copy';
  const actor = document.createElement('p');
  actor.className = 'actor';
  actor.textContent = item.actorName;
  const message = document.createElement('p');
  message.className = 'message';
  message.textContent = item.body;
  copy.append(actor, message);
  const time = document.createElement('time');
  time.dateTime = new Date(item.createdAt).toISOString();
  time.textContent = relativeTime(item.createdAt, now);
  row.append(avatar, copy, time);
  return row;
}

function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function relativeTime(createdAt, current) {
  const delta = current - createdAt;
  if (delta < DAY) return `${Math.max(1, Math.floor(delta / HOUR))}h`;
  if (delta < 7 * DAY) return `${Math.floor(delta / DAY)}d`;
  return new Date(createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
