export const Debug = (() => {
  const scopes = new Map();

  return {
    set(scope, data) {
      if (data == null) {
        scopes.delete(scope);
        return;
      }
      scopes.set(scope, data);
    },
    get(scope) {
      return scopes.get(scope);
    },
    getAll() {
      return Object.fromEntries(scopes);
    },
    clear() {
      scopes.clear();
    },
  };
})();

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatDebugValue(value) {
  if (value === null) return 'null';
  if (typeof value === 'undefined') return 'undefined';

  if (typeof value === 'object') {
    if (Array.isArray(value)) {
      return value
        .map((item, index) =>
          `<div class="debugProperty">${index}: ${formatDebugValue(item)}</div>`
        )
        .join('');
    }

    return Object.entries(value)
      .map(([key, item]) =>
        `<div class="debugProperty">${escapeHtml(key)}: ${formatDebugValue(item)}</div>`
      )
      .join('');
  }

  return escapeHtml(value);
}

export function generateDebugView() {
  const debugInfo = Debug.getAll();
  let view = '<div class="debugView"><table class="debugTable">';

  for (const [scope, data] of Object.entries(debugInfo)) {
    view += `
      <tr>
        <td class="debugScope text">${escapeHtml(scope)}</td>
        <td class="debugValue text">${formatDebugValue(data)}</td>
      </tr>`;
  }

  view += '</table></div>';
  return view;
}
