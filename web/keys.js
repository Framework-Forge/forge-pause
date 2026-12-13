'use strict';
/* Muquifo: menu de teclas do Player Hub. Mesmo teclado e lista da loadscreen,
   lidos de forge-loadscreen/config.json (keys + keybinds) via client/main.lua. */
(function () {
  const k = (id, label, width = 1) => ({ id, label: label ?? id, width });
  const MAIN = [
    [k('Escape', 'Esc', 1.5), ...['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'].map(f => k(f))],
    [k('`', '~ `'), ...'1234567890-='.split('').map(c => k(c)), k('Backspace', '←', 2)],
    [k('Tab', 'Tab', 1.5), ...'QWERTYUIOP[]\\'.split('').map(c => k(c))],
    [k('CapsLock', 'Caps', 1.75), ...'ASDFGHJKL;\''.split('').map(c => k(c)), k('Enter', 'Enter', 2.25)],
    [k('ShiftLeft', 'Shift', 2.25), ...'ZXCVBNM,./'.split('').map(c => k(c)), k('ShiftRight', 'Shift', 2.75)],
    [k('CtrlLeft', 'Ctrl', 1.25), k('Win', 'Win', 1.25), k('AltLeft', 'Alt', 1.25), k('Space', 'Space', 6), k('AltRight', 'Alt', 1.25), k('CtrlRight', 'Ctrl', 1.25)],
  ];
  const NAV = [[], [k('Insert', 'Ins'), k('Home'), k('PageUp', 'PgUp')], [k('Delete', 'Del'), k('End'), k('PageDown', 'PgDn')], [k('Up', '↑')], [k('Left', '←'), k('Down', '↓'), k('Right', '→')], []];
  const NUMPAD = [[],
    [k('NumLock', 'Num'), k('NumpadDivide', '/'), k('NumpadMultiply', '*'), k('NumpadSubtract', '-')],
    [k('Numpad7', '7'), k('Numpad8', '8'), k('Numpad9', '9'), k('NumpadAdd', '+')],
    [k('Numpad4', '4'), k('Numpad5', '5'), k('Numpad6', '6')],
    [k('Numpad1', '1'), k('Numpad2', '2'), k('Numpad3', '3'), k('NumpadEnter', '↵', 1.5)],
    [k('Numpad0', '0', 2), k('NumpadDecimal', '.')],
  ];

  const el = (tag, className, textValue) => { const node = document.createElement(tag); if (className) node.className = className; if (textValue != null) node.textContent = textValue; return node; };
  let dialog;

  function build() {
    dialog = el('dialog', 'keys-dialog');
    dialog.setAttribute('aria-label', 'Teclas');
    const header = el('header', 'keys-dialog__header');
    const back = el('button', 'keys-dialog__back', 'Voltar'); back.type = 'button';
    back.addEventListener('click', () => dialog.close());
    header.append(el('h2', 'keys-dialog__title', 'TECLAS'), back);
    dialog.append(header, el('div', 'keys-keyboard'), el('p', 'keys-info'), el('ul', 'keys-list'));
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
  }

  function segment(row, align, keys, info) {
    const seg = el('div', 'keys-seg keys-seg--' + align);
    for (const { id, label, width } of row || []) {
      const entry = keys[id];
      const on = entry && entry.enabled === true;
      const button = el('button', 'keys-key' + (on ? ' keys-key--on' : ''), label);
      button.type = 'button'; button.style.setProperty('--w', width);
      const desc = on ? String(entry.info || '').trim() : '';
      if (desc) button.title = desc;
      button.addEventListener('click', () => {
        dialog.querySelectorAll('.keys-key--active').forEach(b => b.classList.remove('keys-key--active'));
        if (!desc) { info.textContent = 'Tecla ' + label + ': sem função na cidade.'; return; }
        button.classList.add('keys-key--active');
        info.replaceChildren(el('kbd', null, label), document.createTextNode(desc));
      });
      seg.append(button);
    }
    return seg;
  }

  function open(data) {
    if (!dialog) build();
    const keys = (data && !Array.isArray(data.keys) && data.keys) || {};
    const list = (data && Array.isArray(data.list)) ? data.list : [];
    const board = dialog.querySelector('.keys-keyboard'); board.replaceChildren();
    const info = dialog.querySelector('.keys-info'); info.textContent = 'Clique numa tecla destacada para ver o que ela faz.';
    for (let i = 0; i < MAIN.length; i++) {
      const row = el('div', 'keys-row');
      row.append(segment(MAIN[i], 'main', keys, info), segment(NAV[i], 'nav', keys, info), segment(NUMPAD[i], 'numpad', keys, info));
      board.append(row);
    }
    const ul = dialog.querySelector('.keys-list'); ul.replaceChildren();
    for (const bind of list) {
      if (!bind || !bind.key) continue;
      const li = el('li', 'keys-item');
      const body = el('div');
      body.append(el('strong', null, bind.action || ''));
      if (bind.description) body.append(el('p', null, bind.description));
      li.append(el('kbd', null, bind.key), body);
      ul.append(li);
    }
    if (!ul.children.length) ul.append(el('li', 'keys-empty', 'Nenhuma tecla cadastrada na loadscreen.'));
    if (!dialog.open) dialog.showModal();
    ul.scrollTop = 0;
  }

  window.ForgeKeys = { open, close: () => dialog && dialog.open && dialog.close() };
})();
