export const Debug = (() => {
  const scopes = new Map();

  function normalizeObject(value) {
    if (Array.isArray(value)) {
      return value
        .map((item) => normalizeObject(item))
        .filter((item) => typeof item !== 'undefined');
    }

    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value)
          .filter(([, item]) => typeof item !== 'undefined')
          .map(([key, item]) => [key, normalizeObject(item)])
      );
    }

    return value;
  }

  return {
    set(scope, data) {
      if (data === null || typeof data === 'undefined') {
        scopes.delete(scope);
        return;
      }
      scopes.set(scope, normalizeObject(data));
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

export function setDebugError(source, error) {
  let details = {};

  if (error instanceof Error) {
    details = {
      name: error.name,
      message: error.message,
    };
  } else if (typeof ErrorEvent !== 'undefined' && error instanceof ErrorEvent) {
    details = {
      type: error.type,
      message: error.message || null,
    };
  } else if (error && typeof error === 'object') {
    details = {
      type: error.type || null,
      name: error.name || null,
      message: error.message || error.reason || null,
      ready_state: error.readyState ?? error.target?.readyState ?? null,
      url: error.url || error.target?.url || null,
    };
  } else {
    details = {
      message: String(error),
    };
  }

  Debug.set('error', {
    source,
    ...details,
  });
}

export function clearDebugError(source) {
  if (source) {
    const current = Debug.get('error');
    if (current?.source !== source) return;
  }
  Debug.set('error', null);
}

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
        `<div class="debugProperty"><b>${escapeHtml(key)}</b>: ${formatDebugValue(item)}</div>`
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
