// Prologue and character creation screen.

import { CLASSES, LOOKS, ORIGINS, type ClassId, type OriginId } from '../game/data';
import type { NewHeroInput } from '../game/state';
import { h } from './dom';
import { heroSvg } from './heroSvg';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

export function showCreation(uiRoot: HTMLElement, onDone: (input: NewHeroInput) => void): void {
  const root = h('div', { class: 'creation-root' });
  uiRoot.replaceChildren(root);
  root.replaceChildren(prologue(() => form(root, onDone)));
}

function prologue(next: () => void): HTMLElement {
  return h(
    'div',
    { class: 'screen prologue' },
    h('h1', {}, 'Idle Isekai'),
    h('p', {}, 'It was a perfectly ordinary Tuesday. Then came the truck.'),
    h('p', {}, 'A blinding white light. A marble hall. A goddess looks up from her paperwork, mildly annoyed.'),
    h('p', { class: 'quote' }, '“Another one? Fine. Pick a class, sign here, off you go. Try not to die in the first five minutes.”'),
    h('button', { class: 'primary big', onClick: next }, 'Begin your new life'),
  );
}

function form(root: HTMLElement, onDone: (input: NewHeroInput) => void): void {
  const choice: NewHeroInput = {
    name: '',
    classId: 'warrior',
    originId: 'officeWorker',
    look: { body: 0, hair: 0, skin: 0 },
  };

  const preview = h('div', { class: 'preview' });
  const nameInput = h('input', {
    type: 'text',
    maxlength: '16',
    placeholder: 'Your name (2-16 letters)',
    autocomplete: 'off',
    autocapitalize: 'words',
    enterkeyhint: 'done',
  });
  const submit = h('button', { class: 'primary big', disabled: true }, 'Be reborn!');

  const valid = () => choice.name.length >= 2 && choice.name.length <= 16;
  const refresh = () => {
    preview.innerHTML = heroSvg(choice.classId, choice.look);
    submit.disabled = !valid();
    root.querySelectorAll<HTMLElement>('[data-group]').forEach((el) => {
      const group = el.dataset.group!;
      const value = el.dataset.value!;
      const current =
        group === 'class' ? choice.classId
        : group === 'origin' ? choice.originId
        : String(choice.look[group as keyof NewHeroInput['look']]);
      el.classList.toggle('selected', current === value);
    });
  };

  nameInput.addEventListener('input', () => {
    choice.name = nameInput.value.trim();
    refresh();
  });
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') nameInput.blur();
  });

  const pick = (group: string, value: string) => () => {
    if (group === 'class') choice.classId = value as ClassId;
    else if (group === 'origin') choice.originId = value as OriginId;
    else choice.look[group as 'body' | 'hair' | 'skin'] = Number(value);
    refresh();
  };

  const swatches = (group: 'hair' | 'skin', colors: readonly number[]) =>
    h(
      'div',
      { class: 'swatches' },
      ...colors.map((c, i) =>
        h('button', {
          class: 'swatch',
          style: `background:${hex(c)}`,
          'data-group': group,
          'data-value': String(i),
          'aria-label': `${group} ${i + 1}`,
          onClick: pick(group, String(i)),
        }),
      ),
    );

  const classCards = Object.values(CLASSES).map((c) =>
    h(
      'button',
      { class: 'card', 'data-group': 'class', 'data-value': c.id, onClick: pick('class', c.id) },
      h('strong', {}, c.name),
      h('span', { class: 'muted' }, c.description),
      h('span', { class: 'stats' }, `STR ${c.baseStats.str} · DEX ${c.baseStats.dex} · INT ${c.baseStats.int} · VIT ${c.baseStats.vit}`),
      h('span', { class: 'muted' }, `${c.ability.name}: ${c.ability.description}`),
    ),
  );

  const originCards = Object.values(ORIGINS).map((o) =>
    h(
      'button',
      { class: 'card', 'data-group': 'origin', 'data-value': o.id, onClick: pick('origin', o.id) },
      h('strong', {}, o.name),
      h('span', { class: 'bonus' }, o.bonus),
      h('span', { class: 'muted' }, o.flavor),
    ),
  );

  submit.addEventListener('click', () => {
    if (valid()) onDone({ ...choice, look: { ...choice.look } });
  });

  root.scrollTop = 0;
  root.replaceChildren(
    h(
      'div',
      { class: 'screen creation' },
      h('h2', {}, 'Who will you be?'),
      h(
        'div',
        { class: 'look-row' },
        preview,
        h(
          'div',
          { class: 'look-options' },
          nameInput,
          h(
            'div',
            { class: 'segmented' },
            ...LOOKS.bodyTypes.map((b, i) =>
              h('button', { 'data-group': 'body', 'data-value': String(i), onClick: pick('body', String(i)) }, b),
            ),
          ),
          h('label', {}, 'Hair'),
          swatches('hair', LOOKS.hairColors),
          h('label', {}, 'Skin'),
          swatches('skin', LOOKS.skinTones),
        ),
      ),
      h('h3', {}, 'Class'),
      h('div', { class: 'cards' }, ...classCards),
      h('h3', {}, 'Your life before'),
      h('div', { class: 'cards' }, ...originCards),
      submit,
    ),
  );
  refresh();
}
