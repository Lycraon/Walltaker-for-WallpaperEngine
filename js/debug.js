export class Debug {
  constructor() {
    this.scopes = new Map();
  }

  refresh(context) {
    const { appInfo, settings, appState, baseUrl, apiKeyValid } = context;
    const linkID = settings.linkID?.trim();

    this.set('app', {
      name: appInfo.name,
      version: appInfo.version,
    });
    this.set('link', {
      id: linkID || null,
      base_url: baseUrl,
      url: linkID ? `${baseUrl}/links/${linkID}` : null,
    });
    this.set('api_key', {
      valid: apiKeyValid,
    });
    this.set('media', {
      key: appState.currentMediaKey,
      url: appState.currentMediaUrl,
      md5: appState.currentMd5,
      type: appState.currentMediaType,
      file_type: appState.currentMediaFileType,
    });
    this.set('e6', {
      user: settings.e6_user?.trim() || null,
      connected: appState.e6.connectionSuccess,
      md5: appState.currentMd5,
      favorited: appState.e6.isFavorited,
    });

    if (appState.currentMediaType === 'video') {
      const video = document.getElementById('bVid');
      this.set('video', {
        paused: video?.paused ?? null,
        muted: video?.muted ?? appState.style.video.muted,
        volume: video?.volume ?? appState.style.video.volume,
        default_volume: Number(settings.volume),
        loop: video?.loop ?? settings.loop === 'true',
        timestamp: video?.currentTime ?? null,
        duration: Number.isFinite(video?.duration) ? video.duration : null,
        ready_state: video?.readyState ?? null,
        network_state: video?.networkState ?? null,
        error: video?.error
          ? {
              code: video.error.code,
              message: video.error.message,
            }
          : null,
      });
    } else {
      this.set('video', null);
    }
  }

  normalizeObject(value) {
    if (Array.isArray(value)) {
      return value
        .map((item) => this.normalizeObject(item))
        .filter((item) => typeof item !== 'undefined');
    }

    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value)
          .filter(([, item]) => typeof item !== 'undefined')
          .map(([key, item]) => [key, this.normalizeObject(item)])
      );
    }

    return value;
  }

  set(scope, data) {
    if (data === null || typeof data === 'undefined') {
      this.scopes.delete(scope);
      return;
    }
    this.scopes.set(scope, this.normalizeObject(data));
  }

  get(scope) {
    return this.scopes.get(scope);
  }

  getAll() {
    return Object.fromEntries(this.scopes);
  }

  clear() {
    this.scopes.clear();
  }

  setError(source, error) {
    let details = {};

    if (error instanceof Error) {
      details = { name: error.name, message: error.message };
    } else if (typeof ErrorEvent !== 'undefined' && error instanceof ErrorEvent) {
      details = { type: error.type, message: error.message || null };
    } else if (error && typeof error === 'object') {
      details = {
        type: error.type || null,
        name: error.name || null,
        message: error.message || error.reason || null,
        ready_state: error.readyState ?? error.target?.readyState ?? null,
        url: error.url || error.target?.url || null,
      };
    } else {
      details = { message: String(error) };
    }

    this.set('error', { source, ...details });
  }

  clearError(source) {
    if (source) {
      const current = this.get('error');
      if (current?.source !== source) return;
    }
    this.set('error', null);
  }

  generateView() {
    let view = '<div class="debugView"><table class="debugTable">';

    for (const [scope, data] of Object.entries(this.getAll())) {
      view += `
        <tr>
          <td class="debugScope text">${this.escapeHtml(scope)}</td>
          <td class="debugValue text">${this.formatValue(data)}</td>
        </tr>`;
    }

    view += '</table></div>';
    return view;
  }

  escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  formatValue(value) {
    if (value === null) return 'null';
    if (typeof value === 'undefined') return 'undefined';

    if (typeof value === 'object') {
      if (Array.isArray(value)) {
        return value
          .map((item, index) =>
            `<div class="debugProperty">${index}: ${this.formatValue(item)}</div>`
          )
          .join('');
      }

      return Object.entries(value)
        .map(([key, item]) =>
          `<div class="debugProperty"><b>${this.escapeHtml(key)}</b>: ${this.formatValue(item)}</div>`
        )
        .join('');
    }

    return this.escapeHtml(value);
  }
}
