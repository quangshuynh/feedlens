import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startKeepingFocus } from './focus';

let stop: () => void;

const parse = (html: string) => document.createRange().createContextualFragment(html);

function show(html: string): void {
  document.body.replaceChildren(parse(html));
}

const get = (id: string) => document.getElementById(id) as HTMLElement;
const focused = () => document.activeElement?.id;
const tick = () => new Promise((resolve) => setTimeout(resolve, 5));
/** The change is noticed first, and a timer that starts then puts it right. */
const settle = () => tick().then(tick);

const row = (name: string) => `
  <li id="${name}">
    <button id="open-${name}"></button>
    <div><span></span><button id="menu-${name}"></button></div>
  </li>`;

beforeEach(() => {
  stop = startKeepingFocus();
});
afterEach(() => {
  stop();
  document.body.replaceChildren();
});

describe('when the focused control goes away', () => {
  it('moves on to the same control of the next row, or of the one before', async () => {
    show(`<ul>${row('a')}${row('b')}${row('c')}</ul>`);
    get('menu-b').focus();
    get('b').remove();
    await settle();
    expect(focused()).toBe('menu-c');
    get('c').remove();
    await settle();
    expect(focused()).toBe('menu-a');
  });

  it('prefers what took its place', async () => {
    show('<div id="box"><input id="name"><button id="more"></button></div>');
    get('name').focus();
    get('name').replaceWith(parse('<b id="new"></b>'));
    await settle();
    expect(focused()).toBe('more');
  });

  it('looks further out when a list is empty now, or gone as well', async () => {
    for (const goesToo of ['a', 'list']) {
      show(`
        <section><p><a id="link" href="#x">x</a></p>
        <ul id="list">${row('a')}</ul><p>Empty</p></section>`);
      get('menu-a').focus();
      get('a').remove();
      get(goesToo)?.remove();
      await settle();
      expect(focused(), goesToo).toBe('link');
    }
  });

  it('skips text fields and controls that are off', async () => {
    show(`
      <div><a id="gone" href="#x">x</a><input id="text"><button id="off" disabled></button>
      <button id="good"></button></div>`);
    get('gone').focus();
    get('gone').remove();
    await settle();
    expect(focused()).toBe('good');
  });

  it('starts at the top of a new view', async () => {
    show('<div id="body"><main id="old" tabindex="-1"><a id="link" href="#x">x</a></main></div>');
    get('link').focus();
    get('body').replaceChildren(
      parse(
        '<aside><button></button></aside><main id="new" tabindex="-1"><button></button></main>',
      ),
    );
    await settle();
    expect(focused()).toBe('new');
  });

  it('goes back to the page when a notice is dismissed', async () => {
    show(
      '<button id="a"></button><ul data-notices><li id="n"><button id="undo"></button></li></ul>',
    );
    get('a').focus();
    get('undo').focus();
    get('n').remove();
    await settle();
    expect(focused()).toBe('a');
  });

  it('stays inside a dialog', async () => {
    show(`
      <button id="page"></button>
      <div role="dialog" id="dialog" tabindex="-1"><ul>${row('a')}${row('b')}</ul></div>`);
    get('page').focus();
    get('menu-a').focus();
    get('a').remove();
    // Radix does this for every dialog.
    get('dialog').focus();
    await settle();
    expect(focused()).toBe('menu-b');
  });
});

it('leaves the focus alone when something already has it', async () => {
  show(`
    <div><ul>${row('a')}${row('b')}</ul><button id="other"></button></div>
    <ul data-notices><li><button id="undo"></button></li></ul>`);
  for (const [name, elsewhere] of [
    ['a', 'other'],
    ['b', 'undo'],
  ] as const) {
    get(`menu-${name}`).focus();
    get(elsewhere).focus();
    get(name).remove();
    await settle();
    expect(focused()).toBe(elsewhere);
  }
});

it('does nothing when a control goes away that nobody was using', async () => {
  show(`<ul>${row('a')}${row('b')}</ul>`);
  get('a').remove();
  await settle();
  expect(document.activeElement).toBe(document.body);
});
