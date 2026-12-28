import { request, forgetSession } from './api.js';

const $ = (selector) => document.querySelector(selector);
const workspace = $('#workspace'),
  login = $('#login'),
  dialog = $('dialog'),
  editor = $('#editor');
const filter = $('#filter'),
  search = $('#search');
const statuses = ['Новый', 'В работе', 'Готов', 'Выдан', 'Отменён'];
filter.add(new Option('Все статусы', ''));
for (const title of statuses) filter.add(new Option(title, title));

const displayCar = (car) => [car.make, car.model, car.plate].filter(Boolean).join(' ');
const money = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Almaty' });
const sections = {
  clients: {
    title: 'Клиенты',
    add: 'Добавить клиента',
    edit: 'Изменить клиента',
    remove: 'Удалить клиента?',
    search: 'Поиск по имени или телефону',
    empty: 'Клиентов пока нет',
    hint: 'Добавьте первого клиента, чтобы связать с ним машину и заказ.',
    columns: ['Имя', 'Телефон', 'Комментарий', 'Добавлен'],
    cells: (row) => [row.name, row.phone, row.notes, date.format(new Date(row.createdAt))],
    fields: [
      ['name', 'Имя', 'text', true, 100],
      ['phone', 'Телефон', 'tel', true, 32],
      ['notes', 'Комментарий', 'textarea', false, 1500],
    ],
  },
  cars: {
    title: 'Машины',
    add: 'Добавить машину',
    edit: 'Изменить машину',
    remove: 'Удалить машину?',
    search: 'Марка, модель, номер или владелец',
    empty: 'Машин пока нет',
    hint: 'Укажите марку, модель и выберите владельца.',
    columns: ['Машина', 'Госномер', 'Год выпуска', 'Владелец'],
    cells: (row) => [row.make + ' ' + row.model, row.plate, row.year, clientLabel(row.clientId)],
    fields: [
      ['clientId', 'Владелец', 'clients', true],
      ['make', 'Марка', 'text', true, 60],
      ['model', 'Модель', 'text', true, 80],
      ['plate', 'Госномер', 'text', false, 20],
      ['year', 'Год выпуска', 'number'],
    ],
  },
  orders: {
    title: 'Заказы',
    add: 'Создать заказ',
    edit: 'Изменить заказ',
    remove: 'Удалить заказ?',
    search: 'Работы, машина или клиент',
    empty: 'Заказов пока нет',
    hint: 'Выберите машину и укажите, какие работы нужно выполнить.',
    columns: ['Работы', 'Машина', 'Клиент', 'Статус', 'Сумма'],
    cells: (row) => {
      const car = cars.get(row.carId);
      return [
        row.description,
        car && displayCar(car),
        car && clientLabel(car.clientId),
        row.status,
        row.amount == null ? null : money.format(row.amount) + ' ₸',
      ];
    },
    fields: [
      ['carId', 'Машина', 'cars', true],
      ['description', 'Работы', 'textarea', true, 1500],
      ['status', 'Статус', 'status', true],
      ['amount', 'Стоимость, ₸', 'number'],
    ],
  },
};

let records,
  clients,
  cars,
  active,
  editTarget,
  noticeTimeout,
  pending = false;
function clientLabel(id) {
  const person = clients.get(id);
  return person ? person.name + ' · ' + person.phone : '';
}
function element(tag, text) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  return node;
}
function show(view) {
  for (const part of [workspace, login, $('#failure'), $('#loading')]) part.hidden = part !== view;
  $('nav').hidden = view !== workspace;
  if (view !== workspace) $('#logout').hidden = true;
}
function resetSession(message = '') {
  forgetSession();
  records = clients = cars = null;
  if (dialog.open) dialog.close();
  $('#fields').replaceChildren();
  $('tbody').replaceChildren();
  search.value = '';
  login.reset();
  show(login);
  $('#login .error').textContent = message;
  login.elements.password.focus();
}
function notice(text) {
  clearTimeout(noticeTimeout);
  $('#notice').textContent = text;
  $('#notice').hidden = false;
  noticeTimeout = setTimeout(() => ($('#notice').hidden = true), 2700);
}

async function load() {
  if (pending) return;
  pending = true;
  show($('#loading'));
  try {
    const session = await request('session');
    const keys = Object.keys(sections);
    const lists = await Promise.all(keys.map((key) => request(key)));
    records = Object.fromEntries(keys.map((key, i) => [key, lists[i]]));
    clients = new Map(records.clients.map((item) => [item.id, item]));
    cars = new Map(records.cars.map((item) => [item.id, item]));
    $('#logout').hidden = session.local;
    show(workspace);
    switchSection();
  } catch (error) {
    if (error.status === 401) return resetSession();
    show($('#failure'));
    $('#failure p').textContent = error.message;
  } finally {
    pending = false;
  }
}
login.onsubmit = async (event) => {
  event.preventDefault();
  const submit = $('#login button');
  submit.disabled = true;
  try {
    await request('session', 'POST', { password: login.elements.password.value });
    login.reset();
    await load();
  } catch (error) {
    $('#login .error').textContent = error.message;
  } finally {
    submit.disabled = false;
  }
};
$('#logout').onclick = async () => {
  show($('#loading'));
  try {
    await request('session', 'DELETE');
    resetSession();
  } catch {
    resetSession('Локальный выход выполнен. Не удалось завершить сеанс на сервере.');
  }
};
document.querySelectorAll('.retry').forEach((button) => (button.onclick = load));

function switchSection() {
  if (workspace.hidden) return;
  const key = location.hash.slice(1);
  const next = Object.hasOwn(sections, key) ? key : 'clients';
  if (next !== active) {
    search.value = '';
    filter.value = '';
    if (dialog.open) dialog.close();
  }
  active = next;
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.hash === '#' + active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.title = sections[active].title + ' · Мотор CRM';
  $('#title').textContent = sections[active].title;
  $('#add span').textContent = sections[active].add;
  search.placeholder = window.innerWidth < 480 ? 'Поиск' : sections[active].search;
  filter.hidden = active !== 'orders';
  render();
}
window.addEventListener('hashchange', switchSection);
search.oninput = render;
filter.onchange = render;

function prerequisite() {
  if (active !== 'clients' && !records.clients.length) return 'clients';
  if (active === 'orders' && !records.cars.length) return 'cars';
}
function actionButton(row, remove) {
  const button = element('button');
  button.className = 'icon';
  button.title = remove ? 'Удалить' : 'Изменить';
  button.setAttribute('aria-label', button.title);
  button.innerHTML = remove ? '<svg><use href="#trash"/></svg>' : '<svg><use href="#edit"/></svg>';
  button.onclick = () => openEditor(row, remove);
  return button;
}
function render() {
  const section = sections[active];
  const header = element('tr');
  for (const label of [...section.columns, 'Действия']) header.append(element('th', label));
  $('thead').replaceChildren(header);
  const body = $('tbody');
  body.replaceChildren();
  const query = search.value.trim().toLowerCase();
  const digits = query.replace(/\D/g, '');
  const rows = records[active];
  for (const row of rows) {
    if (active === 'orders' && filter.value && row.status !== filter.value) continue;
    const cells = section.cells(row);
    const matches = cells.some((value) => {
      const text = String(value ?? '').toLowerCase();
      return (
        text.includes(query) ||
        (digits && /^[+\d ()-]+$/.test(query) && text.replace(/\D/g, '').includes(digits))
      );
    });
    if (!matches) continue;
    const tr = element('tr');
    cells.forEach((value, i) => {
      const td = element('td');
      td.dataset.label = section.columns[i];
      if (active === 'clients' && i === 1) {
        const link = element('a', value);
        link.href = 'tel:' + value.replace(/[^+0-9]/g, '');
        td.append(link);
      } else {
        td.textContent = value || '—';
      }
      if (active === 'orders' && i === 0)
        td.append(element('small', date.format(new Date(row.createdAt))));
      tr.append(td);
    });
    const actions = element('td');
    actions.append(actionButton(row, false), actionButton(row, true));
    tr.append(actions);
    body.append(tr);
  }
  const found = body.childElementCount;
  $('#total').textContent = String(rows.length);
  const need = prerequisite();
  $('#add').hidden = Boolean(need);
  $('#empty').hidden = found > 0;
  if (found) return;
  const filtered = Boolean(query || filter.value);
  $('#empty use').setAttribute('href', filtered ? '#search-icon' : '#' + active);
  $('#empty h2').textContent = filtered ? 'Ничего не найдено' : section.empty;
  $('#empty p').textContent = filtered
    ? 'Попробуйте изменить условия поиска.'
    : need === 'clients'
      ? 'Сначала добавьте клиента, чтобы указать владельца машины.'
      : need === 'cars'
        ? 'Для создания заказа сначала добавьте машину.'
        : section.hint;
  $('#guide').hidden = !filtered && !need;
  $('#guide').textContent = filtered ? 'Сбросить фильтры' : need ? sections[need].add : '';
  $('#guide').onclick = () => {
    if (filtered) {
      search.value = '';
      filter.value = '';
      render();
    } else {
      location.hash = need;
      switchSection();
      openEditor();
    }
  };
}

function field([key, label, type, required, max], row) {
  const wrapper = element('label', label + (required ? ' *' : ''));
  const options = {
    clients: () => records.clients.map((r) => [r.id, clientLabel(r.id)]),
    cars: () => records.cars.map((r) => [r.id, displayCar(r) + ' · ' + clientLabel(r.clientId)]),
    status: () => statuses.map((s) => [s, s]),
  };
  const input = element(options[type] ? 'select' : type === 'textarea' ? 'textarea' : 'input');
  if (options[type]) {
    if (type !== 'status')
      input.add(new Option(type === 'clients' ? 'Выберите клиента' : 'Выберите машину', ''));
    for (const [id, text] of options[type]()) input.add(new Option(text, id));
  } else if (type !== 'textarea') {
    input.type = type;
    if (type === 'number') input.step = key === 'amount' ? '0.01' : '1';
  }
  if (max) input.maxLength = max;
  input.required = Boolean(required);
  input.name = key;
  if (row?.[key] != null) input.value = row[key];
  wrapper.append(input);
  return wrapper;
}
const submit = $('#editor [type=submit]');
function openEditor(row = null, remove = false) {
  const spec = sections[active];
  editTarget = { row, remove, key: active };
  $('#form-title').textContent = remove ? spec.remove : row ? spec.edit : spec.add;
  $('#editor .error').textContent = '';
  submit.textContent = remove ? 'Удалить' : 'Сохранить';
  if (remove) {
    const label =
      active === 'clients' ? clientLabel(row.id) : active === 'cars' ? displayCar(row) : row.description;
    $('#fields').replaceChildren(
      element('p', label),
      element('p', 'Восстановить запись после удаления не получится.'),
    );
  } else {
    $('#fields').replaceChildren(...spec.fields.map((spec) => field(spec, row)));
  }
  dialog.showModal();
  dialog.scrollTop = 0;
  if (!remove) $('#fields').querySelector('input,select,textarea').focus();
  else $('.actions .cancel').focus();
}
$('#add').onclick = () => openEditor();
document.querySelectorAll('.cancel').forEach((button) => (button.onclick = () => dialog.close()));
dialog.oncancel = (event) => {
  if (submit.disabled) event.preventDefault();
};
editor.onsubmit = async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  const { row, remove, key } = editTarget;
  const data = Object.fromEntries(new FormData(editor));
  for (const name of ['year', 'amount'])
    if (name in data) data[name] = data[name] === '' ? null : Number(data[name]);
  editor.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  $('#editor .error').textContent = '';
  editor.querySelectorAll('button').forEach((button) => (button.disabled = true));
  try {
    await request(
      key + (row ? '/' + row.id : ''),
      remove ? 'DELETE' : row ? 'PATCH' : 'POST',
      remove ? undefined : data,
    );
    dialog.close();
    notice(remove ? 'Запись удалена' : 'Изменения сохранены');
    search.value = '';
    filter.value = '';
    await load();
  } catch (error) {
    if (error.status === 401) return resetSession(error.message);
    $('#editor .error').textContent = error.message;
    for (const name of Object.keys(error.fields || {}))
      editor.elements.namedItem(name)?.setAttribute('aria-invalid', 'true');
    editor.querySelector('[aria-invalid]')?.focus();
  } finally {
    editor.querySelectorAll('button').forEach((button) => (button.disabled = false));
  }
};
load();
