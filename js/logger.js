export class Logger {
  constructor(scope) {
    this.scope = scope;
  }

  debug(caller, ...entries) {
    log('debug', this.scope, caller, entries);
  }

  info(caller, ...entries) {
    log('info', this.scope, caller, entries);
  }

  warn(caller, ...entries) {
    log('warn', this.scope, caller, entries);
  }

  error(caller, ...entries) {
    log('error', this.scope, caller, entries);
  }
}
function log(level, scope, caller, entries) {
  const prefix = `[${scope}:${caller}]`;
  const last = entries.at(-1);
  const object = last && typeof last === 'object' ? entries.pop() : null;

  console[level](prefix, ...entries, ...(object ? [object] : []));
}

