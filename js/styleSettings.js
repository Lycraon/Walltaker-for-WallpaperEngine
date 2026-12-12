import { getRGBColor } from "./utils.js";
import { Logger } from "./logger.js";

export default class StyleSettings {
  constructor() {
    this.log = new Logger("styleSettings");
  }

  setCssProperty(selector, property, value) {
    const styleElement = document.getElementById('dynCSS');
    if (!styleElement) return;

    let rule = styleElement.textContent || '';
    const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rulePattern = new RegExp(`(${escapedSelector}\\s*\\{[^}]*)(\\})`);

    if (rulePattern.test(rule)) {
      rule = rule.replace(rulePattern, `$1${property}: ${value};$2`);
    } else {
      rule += `\n${selector} { ${property}: ${value}; }`;
    }

    styleElement.textContent = rule;
  }

  setBaseSettings(settings) {
    this.setCssProperty('*', 'font-size', settings.fontSize);
  }

  setBody(settings, styleState) {
    const color = settings.background_color + ' ' + styleState.bOpacity;
    this.setCssProperty(
      'body',
      'background-color',
      `${getRGBColor(color)} !important`
    );
  }

  setAreas(settings) {
    this.setCssProperty('.area', 'max-width', settings.maxAreaWidth);
  }

  setText(settings) {
    this.setCssProperty('.text', 'color', getRGBColor(settings.textColor));
  }

  setCanvas(settings) {
    this.setCssProperty('#canvas', 'width', `${settings.zoom_w}% !important`);
    this.setCssProperty('#canvas', 'height', `${settings.zoom_h}% !important`);
    this.setCssProperty('#canvas', 'margin-top', `${settings.canv_y}% !important`);
    this.setCssProperty('#canvas', 'margin-left', `${settings.canv_x}% !important`);
  }

  setBackgroundMedia(settings, mediaUrl = '', lastUrl = '') {
    this.setCssProperty(
      '#bImg',
      'content',
      `url(${mediaUrl || lastUrl || ''})`
    );
    this.setCssProperty('#bImg', 'background-repeat', 'no-repeat');
    this.setCssProperty('#bImg', 'object-fit', `${settings.objfit} !important`);
    this.setCssProperty('#bImg', 'position', 'absolute');
  }

  changeSettings(settings, styleState, mediaUrl = '', lastUrl = '') {
    styleState.reloadColors = false;
    this.setBaseSettings(settings);
    this.setBody(settings, styleState);
    this.setAreas(settings);
    this.setText(settings);
    this.setCanvas(settings);
    this.setBackgroundMedia(settings, mediaUrl, lastUrl);
    this.setVideoSettings(document.getElementById('bVid'), settings, styleState);
  }

  setVideoSettings(video, settings, styleState) {
    if (!video) {
      this.log.error("setVideoSettings", "element not found");
      return;
    }

    if (styleState.video.volume === null) {
      const configuredVolume = Number(settings.volume);
      styleState.video.volume = Number.isFinite(configuredVolume)
        ? Math.min(1, Math.max(0, configuredVolume))
        : 1;
      styleState.video.muted = styleState.video.volume === 0;
    }

    video.controls = settings.videocontrols === 'full';
    video.preload = 'auto';
    video.playsInline = true;
    video.style.display = 'block';
    video.style.position = 'absolute';
    video.style.zIndex = '2';
    video.style.objectFit = settings.objfit;
    video.volume = styleState.video.volume;
    video.muted = styleState.video.muted;
    video.defaultMuted = styleState.video.muted;
    video.autoplay = settings.autoplay === 'true';
    video.loop = settings.loop === 'true';
  }
}
