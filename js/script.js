/*jshint esversion: 8 */

import { appInfo } from "./metadata.js";
import { areaNames, areas } from "./areas.js";
import { settings } from "./settings.js";
import { packWeights, reactions, reacts } from "./reactions.js";
import { appState } from "./appState.js";
import { Debug } from "./debug.js";
import { Logger } from "./logger.js";
import { Events } from "./events.js";
import * as E6 from "./e6.js";
import { WalltakerApi } from "./api.js";
import { getMediaKey, getMd5, getMediaType, getMediaFileType } from "./media.js";
import StyleSettings from "./styleSettings.js";
import * as DomUtils from "./domUtils.js";

const log = new Logger("script");
const debug = new Debug();
const styleSettings = new StyleSettings();

function initEvents() {
  new Events()
    .register('addFavorite', setAddFavEvents)
    .register('video', setbImgEvents)
    .register('videoControls', setbVideoEvents)
    .register('reactionDropdown', setReactDropdownEvents)
    .register('reactionButtons', setReactButtonsEvents)
    .init();
}

function addStylesheet(path) {
  if (document.querySelector(`link[href="${path}"], link[href="./${path}"]`)) {
    return;
  }

  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.type = 'text/css';
  stylesheet.href = path;
  document.head.appendChild(stylesheet);
}

addStylesheet('styles/debug.css');

const e6Api = new E6.E6Api(appInfo);
const walltakerApi = new WalltakerApi(appInfo);

function refreshDebugInfo() {
  debug.refresh({
    appInfo,
    settings,
    appState,
    baseUrl: WalltakerApi.NormalizeServerUrl(settings.serverURL),
    apiKeyValid: WalltakerApi.IsAPIKeyValid(settings.api_key),
  });
  refreshDebugView();
}

refreshDebugInfo();

function getWalltakerClientName() {
  return `${appInfo.name}/${appInfo.version}`;
}

function clearWalltakerReconnect() {
  if (appState.walltakerSocket.reconnect) {
    clearTimeout(appState.walltakerSocket.reconnect);
    appState.walltakerSocket.reconnect = null;
  }
}

function showWalltakerError(message) {
  $('#centerMessage').html(message);
  DomUtils.setVisible('#rcenter-center');
  debug.setError('walltaker', message);
  refreshDebugView();
  refreshDebugInfo();
}

function disconnectWalltakerSocket() {
  clearWalltakerReconnect();
  appState.walltakerSocket.intent = null;
  appState.walltakerSocket.subscriptionIdentifier = null;
  appState.walltakerSocket.watchedUser = null;

  if (appState.walltakerSocket.socket) {
    appState.walltakerSocket.socket.onopen = null;
    appState.walltakerSocket.socket.onmessage = null;
    appState.walltakerSocket.socket.onerror = null;
    appState.walltakerSocket.socket.onclose = null;
    appState.walltakerSocket.socket.close();
    appState.walltakerSocket.socket = null;
  }
}

function performWalltakerAction(action, data = {}) {
  if (
    !appState.walltakerSocket.socket ||
    appState.walltakerSocket.socket.readyState !== WebSocket.OPEN ||
    !appState.walltakerSocket.subscriptionIdentifier
  ) {
    return false;
  }

  appState.walltakerSocket.socket.send(
    JSON.stringify({
      command: 'message',
      identifier: appState.walltakerSocket.subscriptionIdentifier,
      data: JSON.stringify({
        action,
        ...data,
      }),
    })
  );
  return true;
}

function clearSetterInfo() {
  proccessSetterSetBy(null, appState.lastSetBy);
  $('#SetterInfo').html('');
}

function watchSetterUser(username, force = false) {
  if (settings.showSetterData !== 'true') {
    clearSetterInfo();
    return;
  }

  const trimmedUsername = username?.trim();
  if (!trimmedUsername) {
    clearSetterInfo();
    return;
  }

  const watchIntent = {
    username: trimmedUsername,
    api_key: settings.api_key?.trim() || '',
  };

  if (
    !force &&
    appState.walltakerSocket.watchedUser &&
    appState.walltakerSocket.watchedUser.username === watchIntent.username &&
    appState.walltakerSocket.watchedUser.api_key === watchIntent.api_key
  ) {
    return;
  }

  if (!performWalltakerAction('watch_user', watchIntent)) {
    return;
  }

  appState.walltakerSocket.watchedUser = watchIntent;
}

function handleWalltakerUserMessage(data) {
  if (!data.watching) {
    clearSetterInfo();
    return;
  }

  const userData = data.user;
  proccessSetterSetBy(userData, userData?.username || appState.lastSetBy);
  processSetterLinkInfos(userData);
}

function scheduleWalltakerReconnect(intent) {
  clearWalltakerReconnect();

  if (!intent || settings.overrideURL || !settings.linkID?.trim()) {
    return;
  }

  appState.walltakerSocket.reconnect = setTimeout(() => {
    if (JSON.stringify(appState.walltakerSocket.intent) === JSON.stringify(intent)) {
      connectWalltakerSocket();
    }
  }, appState.walltakerSocket.reconnectDelay);
}

function connectWalltakerSocket() {
  if (settings.overrideURL) {
    disconnectWalltakerSocket();
    return;
  }

  const linkID = settings.linkID?.trim();
  if (!linkID) {
    disconnectWalltakerSocket();
    showWalltakerError(
      'Looks like there is no Link set yet <br />Got to the wallpaper settings and put your link-number into the first box'
    );
    return;
  }

  const serverURL = WalltakerApi.NormalizeServerUrl(settings.serverURL);
  settings.serverURL = serverURL;
  walltakerApi.SetServerUrl(serverURL);

  const intent = { linkID, serverURL };
  appState.walltakerSocket.intent = intent;
  clearWalltakerReconnect();

  if (appState.walltakerSocket.socket) {
    appState.walltakerSocket.socket.onclose = null;
    appState.walltakerSocket.socket.close();
    appState.walltakerSocket.socket = null;
  }

  const cableUrl = WalltakerApi.GetCableUrl(serverURL);
  const identifier = JSON.stringify({
    channel: 'LinkChannel',
    link_id: linkID,
    client: getWalltakerClientName(),
  });
  appState.walltakerSocket.subscriptionIdentifier = identifier;

  log.info('connectWalltakerSocket', 'Connecting Walltaker websocket to', cableUrl);
  const socketUrl = new URL(cableUrl);
  const apiKey = settings.api_key?.trim();
  if (apiKey) socketUrl.searchParams.set('api_key', apiKey);
  const socket = new WebSocket(socketUrl.toString());
  appState.walltakerSocket.socket = socket;

  socket.onopen = () => {
    log.info('connectWalltakerSocket', 'Walltaker websocket opened');
    socket.send(
      JSON.stringify({
        command: 'subscribe',
        identifier,
      })
    );
  };

  socket.onmessage = (event) => {
    let envelope = null;
    try {
      envelope = JSON.parse(event.data);
    } catch (error) {
      console.error('[script::connectWalltakerScocket]', 'Invalid Walltaker websocket payload:', error);
      debug.setError('walltaker_payload', error);
      refreshDebugView();
      return;
    }

    if (envelope.type === 'ping' || envelope.type === 'welcome') {
      return;
    }

    if (envelope.type === 'confirm_subscription') {
      console.log('[script::connectWalltakerSocket]', 'Walltaker subscription confirmed');
      debug.clearError('walltaker');
      refreshDebugView();
      DomUtils.setHidden('#rcenter-center');
      watchSetterUser(appState.lastSetBy);
      return;
    }

    if (envelope.type === 'reject_subscription') {
      showWalltakerError('Walltaker rejected the websocket subscription.');
      return;
    }

    const data = envelope.message;
    if (!data) {
      return;
    }

    if (data.type === 'user') {
      handleWalltakerUserMessage(data);
      return;
    }

    if (!data.success) {
      showWalltakerError(
        `Server returned an error! <br>Check your server URL and link number! <br>[${data.why || 'Unknown error'}]`
      );
      return;
    }

    DomUtils.setHidden('#rcenter-center');
    setNewPost(data);
  };

  socket.onerror = (error) => {
    console.error('[script::connectWalltakerSocket]', 'Walltaker websocket error:', error);
    debug.setError('walltaker_socket', {
      type: error.type || 'socket_error',
      readyState: socket.readyState,
      url: socket.url,
    });
    refreshDebugView();
  };

  socket.onclose = () => {
    console.log('[script::connectWalltakerSocket]', 'Walltaker websocket closed');
    if (appState.walltakerSocket.socket === socket) {
      appState.walltakerSocket.socket = null;
      scheduleWalltakerReconnect(intent);
    }
  };
}

//reaction-data
const reactButttons = [
  {
    id: 'btn_hate',
    elem: 'tt_hate',
    txt: 'Hate it',
    reactID: 'disgust',
  },
  {
    id: 'btn_ok',
    elem: 'tt_ok',
    txt: 'Thanks',
    reactID: 'ok',
  },
  {
    id: 'btn_love',
    elem: 'tt_love',
    txt: 'Love it',
    reactID: 'horny',
  },
  {
    id: 'btn_cum',
    elem: 'tt_came',
    txt: 'I came',
    reactID: 'came',
  },
];

function Initialization() {
  appState.init = true;

  console.log('[script::Initialization]', 'Starting initialization', {
    linkID: settings.linkID,
    serverURL: settings.serverURL,
    overrideURL: settings.overrideURL,
  });
  connectWalltakerSocket();
  /*uset setInterval instead of setTimeout? */
}

let pageLoaded = false;
let propertiesApplied = false;

function initializeWhenReady() {
  console.log('[script::initializeWhenReady]', 'Readiness check', {
    pageLoaded,
    propertiesApplied,
    initialized: appState.init,
    linkID: settings.linkID,
  });
  if (!propertiesApplied || appState.init) return;

  if (settings.overrideURL) {
    setCustomUrl(settings.overrideURL);
  } else {
    Initialization();
  }
}

function ensureInitialized() {
  console.log('[script::ensureInitialized]', 'Ensuring initialization', {
    initialized: appState.init,
    pageLoaded,
    propertiesApplied,
  });
  if (appState.init) {
    connectWalltakerSocket();
  } else {
    initializeWhenReady();
  }
}

//start Checks for Updates when page loaded
window.onload = function () {
  pageLoaded = true;
  log.info('window.onload', 'Window loaded', {
    propertiesApplied,
    initialized: appState.init,
  });

  if (propertiesApplied) {
    initializeWhenReady();
  }
};

class UpdateLooper {
  static Canvas = null;
  static e6 = null;
  static Setter = null;
}

window.wallpaperPropertyListener = {
  applyUserProperties: function (properties) {
    log.info('propertyListener', 'loading properties', {
      pageLoaded,
      initialized: appState.init,
      linkID: properties.linkID?.value,
    });
    
    propertiesApplied = true;
    try {

    let realoadSetter = false;
    let reloadCanvas = false;

    //process wallpaper properties
    ProcessPropertyToSetting(
      properties,
      'server_url',
      () => {
        appState.lastLinkData = null;
        reloadCanvas = true;
      },
      'serverURL'
    );

    ProcessPropertyToSetting(
      properties,
      'vid_volume',
      () => {},
      'volume'
    );

    ProcessPropertyToSetting(properties, 'linkID', (value) => {
      appState.lastUrl = '';
      appState.lastLinkData = null;
      reloadCanvas = true;
    });
    console.log('[script::propertyListener]', 'linkID processed', {
      linkID: settings.linkID,
    });

    ProcessProperty(properties, 'api_key', (value) => {
      if (SetApiKey(properties.api_key.value)) {
        reloadCanvas = true;
        appState.walltakerSocket.watchedUser = null;
        watchSetterUser(appState.lastSetBy);
        if (appState.walltakerSocket.subscriptionIdentifier) {
          connectWalltakerSocket();
        }
      }
    });

    ProcessPropertyToSetting(properties, 'objfit', () => {
      reloadCanvas = true;
    });
    ProcessPropertyToSetting(properties, 'videocontrols');
    ProcessPropertyToSetting(properties, 'autoplay');
    ProcessPropertyToSetting(properties, 'loop');
    ProcessPropertyToSetting(
      properties,
      'backg_color',
      () => {
        appState.style.reloadColors = true;
      },
      'background_color'
    );
    ProcessPropertyToSetting(
      properties,
      'text_color',
      () => {
        appState.style.reloadColors = true;
      },
      'textColor'
    );
    ProcessProperty(properties, 'area_maxWidth', (value) => {
      settings.maxAreaWidth = value + 'vw';
    });
    ProcessPropertyToSetting(
      properties,
      'font_size',
      () => {},
      'fontSize'
    );
    ProcessPropertyToSetting(
      properties,
      'set_by',
      () => {
        reloadCanvas = true;
      },
      'textPos'
    );
    ProcessPropertyToSetting(
      properties,
      'setterData',
      () => {
        reloadCanvas = true;
        appState.walltakerSocket.watchedUser = null;
        watchSetterUser(appState.lastSetBy);
      },
      'showSetterData'
    );
    ProcessPropertyToSetting(
      properties,
      'setterLinks',
      () => {
        reloadCanvas = true;
      },
      'listSetterLinks'
    );
    ProcessPropertyToSetting(
      properties,
      'setterInfo',
      () => {
        reloadCanvas = true;
      },
      'setterInfoPos'
    );
    ProcessProperty(properties, 'reaction', (value) => {
      settings.reactPos = value;
      settings.responsePos = value;
      reloadCanvas = true;
    });

    ProcessPropertyToSetting(properties, 'zoom_w');
    ProcessPropertyToSetting(properties, 'zoom_h');
    ProcessPropertyToSetting(properties, 'canv_x');
    ProcessPropertyToSetting(properties, 'canv_y');

    ProcessPropertyToSetting(
      properties,
      'e6_name',
      () => {
        reloadCanvas = true;
        appState.e6.overrideUpdate = true;
      },
      'e6_user'
    );
    ProcessPropertyToSetting(properties, 'e6_api', () => {
      reloadCanvas = true;
      appState.e6.overrideUpdate = true;
    });

    let packs = Object.keys(reactions).sort(
      (a, b) => (packWeights[b] ?? 0) - (packWeights[a] ?? 0)
    );
    console.log('[script::propertyListener]', '[[packs:]]' + packs.toString());

    if (SetReactionpacks(packs)) reloadCanvas = true;

    let customReactions = Array.from(
      { length: 6 },
      (_, i) => properties[`reaction${i + 1}`]?.value || ''
    );

    if (customReactions != reactions.customReactions) {
      console.log('[script::propertyListener]', 'Custom reactions changed:', customReactions);
      reactions.custom = customReactions;
      reloadCanvas = true;
    }

    ProcessPropertyToSetting(properties, 'scrollspeed', () => {
      reloadCanvas = true;
    });

    ProcessProperty(properties, 'debug', (value) => {
      settings.debug = value === true || value === 'true';
      reloadCanvas = true;
    });

    console.log('[script::propertyListener]', 'Properties applied', {
      linkID: settings.linkID,
      serverURL: settings.serverURL,
      overrideURL: settings.overrideURL,
    });
    refreshDebugInfo();
    initializeWhenReady();

    //-----------------------------------------------------------------------------------------------
    if (settings.overrideURL) {
      styleSettings.changeSettings(settings, appState.style, appState.currentMediaUrl, appState.lastUrl);
      return;
    }

    if (reloadCanvas) {
      appState.overrideUpdate = true;
      if (appState.lastLinkData) setNewPost(appState.lastLinkData);
      else ensureInitialized();
    } else {
      styleSettings.changeSettings(settings, appState.style, appState.currentMediaUrl, appState.lastUrl);
    }

    if (appState.style.reloadColors) {
      styleSettings.changeSettings(settings, appState.style, appState.currentMediaUrl, appState.lastUrl);
    }

    if (realoadSetter) watchSetterUser(appState.lastSetBy);
    } catch (error) {
      console.error('[script::propertyListener]', 'Property processing failed:', error);
    }
  },
};

/**
 * Processes a property from the given properties object by its name and applies a callback function to its value.
 *
 * @param {Object} properties - The object containing properties to process.
 * @param {string} propName - The name of the property to process. Must be a non-empty string.
 * @param {Function} callback - The callback function to execute with the property's value.
 * @returns {boolean} - Returns `true` if the property was successfully processed, otherwise `false`.
 *
 * @throws {Error} - If an error occurs during the execution of the callback function.
 */
function ProcessProperty(properties, propName, callback) {
  if (!propName?.trim()) {
    console.error('[script::ProcessProperty]',`Propertyname is empty!`);
    return false;
  }

  if (!Object.hasOwn(properties, propName)) {
    //console.log(`No Property ${propName}`);
    return false;
  }

  try {
    callback(properties[propName].value);
    return true;
  } catch (error) {
    console.error('[script::ProcessProperty]', `Error processing property ${propName}:`, error);
  }

  return false;
}

/**
 * Processes a property from a given properties object and maps it to a corresponding setting.
 * Optionally, a callback can be executed after the property is processed.
 *
 * @param {Object} properties - The object containing the properties to process.
 * @param {string} propName - The name of the property to process.
 * @param {Function} [callback=() => {}] - An optional callback function to execute after processing the property.
 * @param {string} [settingName=propName] - The name of the setting to map the property to. Defaults to the property name.
 * @returns {boolean} - Returns `false` if the property name, setting name, or setting is invalid; otherwise, the result of `ProcessProperty`.
 *
 * @throws {Error} - If an error occurs during the execution of the callback function.
 */
function ProcessPropertyToSetting (
  properties,
  propName,
  callback = () => {},
  settingName = propName
) {
  if (!propName?.trim() || !settingName?.trim()) {
    console.error('[script::ProcessPropertyToSetting]',`Property- or settingname is empty!`);
    return false;
  }

  if (!Object.hasOwn(settings, settingName)) {
    console.error('[script::ProcessPropertyToSetting]', `Setting ${settingName} not found`);
    return false;
  }

  return ProcessProperty(properties, propName, (value) => {
    try {
      settings[settingName] = '' + value;
      console.log(
        '[script::ProcessPropertyToSetting]',`prop:${propName} → setting:${settingName} | value = ${value}`
      );
      callback(value);
    } catch (error) {
      console.error(
        '[script::ProcessPropertyToSetting]',`Error processing propertyToSetting ${propName} to ${settingName}:`,
        error
      );
    }
  });
}

function SetApiKey(apiKey) {
  settings.api_key = '' + apiKey?.trim();
  return true;
}

// returns true if the reaction packs have changed
function SetReactionpacks(packs) {
  console.log('[script::SetReactionpacks]','setting reaction packs: ' + packs.toString());
  const oldPacks = [...appState.reactPacks];

  appState.reactPacks = Object.keys(reactions)
    .sort((a, b) => (packWeights[b] ?? 0) - (packWeights[a] ?? 0))
    .filter((packItem) => packs.includes(packItem));
  return JSON.stringify(oldPacks) !== JSON.stringify(appState.reactPacks);
}

function setCustomUrl(url) {
  disconnectWalltakerSocket();
  appState.lastUrl = url;
  void setOverrideMedia(url);
  console.log('[script::setCustomUrl]','custom url ' + settings.overrideURL);

  settings.showTooltips = false;
  initEvents();

  styleSettings.changeSettings(settings, appState.style, appState.currentMediaUrl, appState.lastUrl);
}

async function setOverrideMedia(url) {
  if (!url?.trim()) {
    clearBackground();
    return;
  }

  appState.style.bOpacity = settings.background_opacity;
  appState.currentMediaKey = getMediaKey(url);
  appState.currentMediaUrl = url;
  appState.currentMd5 = getMd5(url);
  appState.currentMediaType = await getMediaType(url);
  appState.currentMediaFileType = getMediaFileType(url);

  if (appState.currentMediaType === 'video') {
    updateMedia('#bVid', url, '#bImg', true);
  } else {
    preloadImage(url);
    updateMedia('#bImg', url, '#bVid', true);
  }

  styleSettings.changeSettings(
    settings,
    appState.style,
    appState.currentMediaUrl,
    appState.lastUrl
  );
  refreshDebugInfo();
}

//changes Settings mostly CSS stuff
//takes WallpaperEngine color string and converts it into (usable) rgb/rgba format
function clearCurrentPostAppStater() {
  appState.currentMediaKey = null;
  appState.currentMediaUrl = '';
  appState.currentMd5 = null;
  appState.currentMediaType = null;
  appState.currentMediaFileType = null;
}

function clearBackground() {
  clearCurrentPostAppStater();
  appState.style.bOpacity = '0';
  $('#bVid').attr('src', '');
  $('#bImg').attr('src', '');
  refreshDebugInfo();
}

async function UpdatePostUrl(url, force = false) {
  if (!url?.trim()) {
    console.log('[script::UpdatePostUrl]', 'URL is empty or null, clearing background.');
    clearBackground();
    return;
  }

  const mediaKey = getMediaKey(url);
  if (!force && mediaKey === appState.currentMediaKey) return;

  appState.style.bOpacity = settings.background_opacity;

  const mediaType = await getMediaType(url);
  if (mediaType === 'video') {
    //Handle video
    updateMedia('#bVid', url, '#bImg', force);
  } else {
    //Handle image
    preloadImage(url);
    updateMedia('#bImg', url, '#bVid', force);
  }

  appState.currentMediaKey = mediaKey;
  appState.currentMediaUrl = url;
  appState.currentMd5 = getMd5(url);
  appState.currentMediaType = mediaType;
  appState.currentMediaFileType = getMediaFileType(url);
  refreshDebugInfo();
}

function preloadImage(url) {
  // Remove any existing temporary images
  while (document.getElementById('temp')) {
    $('#temp').remove();
  }

  // Create and append a hidden image element to preload the image
  const img = document.createElement('img');
  img.style.visibility = 'hidden';
  img.src = url;
  img.id = 'temp';
  document.body.appendChild(img);
}

function updateMedia(visibleSelector, url, hiddenSelector, force = false) {
  const element = document.querySelector(visibleSelector);
  if (force && element) {
    element.removeAttribute('src');
  }
  $(visibleSelector).attr('src', url);
  DomUtils.setVisible(visibleSelector);

  DomUtils.setHidden(hiddenSelector);
  $(hiddenSelector).attr('src', '');

  if (visibleSelector === '#bVid') {
    const video = document.getElementById('bVid');
    DomUtils.setVisible('#bVid');
    DomUtils.setHidden('#bImg');
    styleSettings.setVideoSettings(
      video,
      settings,
      appState.style
    );
    if (settings.autoplay === 'true') {
      const playResult = video.play();
      if (playResult?.catch) {
        playResult.catch((error) => {
          log.warn('setbVideoEvents', 'Autoplay blocked', {
            error: error.message,
          });
        });
      }
    }
  }
}

function NewPost_ProcessSetBy(variables, data) {
  //Update appState.lastSetBy
  if (data?.set_by) {
    console.log('[script::NewPost_ProcessSetBy]', `appState.lastSetBy => ${data.set_by}`);
    if (appState.lastSetBy !== data.set_by) {
      appState.walltakerSocket.watchedUser = null;
    }
    appState.lastSetBy = data.set_by;
  } else if (!appState.lastSetBy || appState.lastUrl != data.post_url_backup) {
    console.log('[script::NewPost_ProcessSetBy]', 'new wallpaper without setBy => anon');
    appState.walltakerSocket.watchedUser = null;
    appState.lastSetBy = null;
  }

  if (!settings.textPos || settings.textPos == areaNames.na) {
    return;
  }

  // Add element for "set by" text
  variables[settings.textPos] += '<div><p id="setBy" class="text"></p></div>';
}

function NewPost_ProcessSetterData(variables) {
  if (
    settings.showSetterData !== 'true' ||
    !settings.setterInfoPos ||
    settings.setterInfoPos == areaNames.na
  ) {
    return;
  }

  // Add element for setter info text
  variables[settings.setterInfoPos] +=
    '<div id="SetterInfo" class="darkBackground"></div>';
}

function NewPost_ProcessReactionButtons(variables) {
  console.log('[script::NewPost_ProcessReactionButtons]', 'processReactionButtons');

  if (!settings.reactPos || settings.reactPos == areaNames.na) {
    return;
  }
  if (!WalltakerApi.IsAPIKeyValid(settings.api_key)) {
    return;
  }

  const packs =
    appState.reactPacks.length > 0 ? appState.reactPacks : appState.reactPacks;

  const reactionForm = `
		<form>
			${buildReactDrop(packs)}
			<p class="spacer"></p>
			${buildReactButtons()}
		</form>
		<p class="spacer"></p>
	`;

  variables[settings.reactPos] += reactionForm;
}

function buildReactButtons() {
  const buttons = reactButttons
    .map((btn) =>
      GetReactionButton(btn.id, reacts[btn.reactID], btn.elem, btn.txt)
    )
    .join('');

  return `
		<div id="buttons">
			${buttons}
		</div>
	`;
}

function buildReactDrop(packs) {
  // Create the dropdown structure
  const reactDrop = `
		<div id="reactDrop">
			<button type="button" id="btn_reactDD">
				<p id="btn_reactDD_value"></p>
				<p id="btn_reactDD_arrow"><i class="fa-solid fa-chevron-down"></i></p>
			</button>
			<div id="reactDD">
				${buildScrollButton(
          'reactDD_scrollBtn_up',
          '<i class="fa-solid fa-caret-up fa-lg"></i>'
        )}
				<div id="reactDD_scroll">
					${buildReactOptions(packs)}
				</div>
				${buildScrollButton(
          'reactDD_scrollBtn_down',
          '<i class="fa-solid fa-caret-down fa-lg"></i>'
        )}
			</div>
		</div>
	`;
  return reactDrop;
}

function buildScrollButton(id, symbol) {
  return `
        <button id="${id}" type="button" class="reactDD_scrollBtn" style="visibility: hidden;">
            ${symbol}
        </button>
    `;
}

function buildReactOptions(packs) {
  return (
    '<a href="#" class="reactDD_litxt"></a>' + //empty reaction
    packs
      .flatMap((pack) => reactions[pack] || [])
      .filter((packText) => packText.trim())
      .map((packText) => `<a href="#" class="reactDD_litxt">${packText}</a>`)
      .join('\r\n')
  );
}

function NewPost_ProcessCurrentResponse(variables, data) {
  if (!settings.responsePos || settings.responsePos === areaNames.na) {
    return;
  }

  const hasResponse = data.response_type > '' || data.response_text > '';
  const response = `<span id="responseType">${
    reacts[data.response_type] ?? ' '
  }</span><span id="responseText">${data.response_text ?? ''}</span>`;

  // Append the response to the appropriate area
  variables[settings.responsePos] += `
		<div>
			<p id="reactText" class="text darkBackground" >${
        hasResponse ? response : ''
      }</p>
		</div>
	`;
}

function NewPost_ProcessE6(variables) {
  console.log('[script::NewPost_ProcessE6]','running newPost e6 method...');

  if (
    !settings.e6_Pos ||
    settings.e6_Pos === areaNames.na ||
    !settings.e6_user?.trim() ||
    !settings.e6_api?.trim()
  ) {
    return;
  }
  //'<p id="e6Infos" class="text"></p>';

  //welcome to the horny zone
  variables[settings.e6_Pos] += ` 
		<div id="e6Zone">
			<button id="addFav" disabled>${getAddFavHtml('loading')}</button>
		</div>
	`;
}

function hasPostChanged(data) {
  return (
    appState.lastUrl !== data.post_url_backup ||
    (data.set_by || null) !== (appState.lastSetBy || null) ||
    data.response_text !== appState.lastResponseText ||
    data.response_type !== appState.lastResponseType
  );
}

function UpdateAppLinkState(data) {
  appState.lastUrl = data.post_url_backup;
  appState.lastResponseType = data.response_type;
  appState.lastResponseText = data.response_text;
}

function setNewPost(data) {
  if (settings.overrideURL) return;
  //Check for changes if false skip code
  //this is for perfomance (local & network)
  if (!data){
    console.warn('[script::setNewPost]','called with null data, skipping update.');
    return;
  }
  var isSamePost = !hasPostChanged(data) && appState.overrideUpdate != true;
  if (isSamePost) {
    console.log('[script::setNewPost]','No changes detected, skipping update.');
    return;
  }

  //set in case override was ture
  appState.lastLinkData = data;
  const forceMediaReload =
    appState.lastUrl !== data.post_url_backup &&
    appState.overrideUpdate != true;
  appState.overrideUpdate = false;
  appState.e6.overrideUpdate = true;

  console.log('[script::setNewPost]','Updating link data!', data.post_url_backup);
  void UpdatePostUrl(data.post_url_backup, forceMediaReload);

  setAreas(generateAreaContents(data));

  initEvents();
  UpdateAppLinkState(data);
  styleSettings.changeSettings(settings, appState.style, appState.currentMediaUrl, appState.lastUrl);
  watchSetterUser(data.set_by, true);
  void e6_Update();
}

function generateAreaContents(data) {
  //String variables for areas
  const variables = areas.reduce((acc, area) => ({ ...acc, [area]: '' }), {});

  console.log('[script::generateAreaContents]', 'Generating areas', {
    areaNames,
    areas,
    settings: {
      textPos: settings.textPos,
      setterInfoPos: settings.setterInfoPos,
      reactPos: settings.reactPos,
      responsePos: settings.responsePos,
      e6_Pos: settings.e6_Pos,
    },
  });
  
  if(settings.debug){
    variables[areaNames.cl] = debug.generateView();
  }

  NewPost_ProcessSetBy(variables, data);
  NewPost_ProcessSetterData(variables);
  NewPost_ProcessReactionButtons(variables);
  NewPost_ProcessCurrentResponse(variables, data);
  NewPost_ProcessE6(variables);

  console.log('[script::generateAreaContents]', 'Generated area contents', variables);
  return variables;
}

function getAreaContents() {
  const areaContents = {};
  areas
    .filter((area) => area != areaNames.na && area != areaNames.cc)
    .forEach((area) => {
      areaContents[area] = $('#' + area).html();
    });
  return areaContents;
}

/** overwrites the html for each area with the coresponding variables */
function setAreas(areaContents) {
  console.log('[script::setAreas]', 'Setting area contents', areaContents);
  areas
    .filter((area) => area != areaNames.na) //filter out void area
    .forEach((area) => {
      if (area == areaNames.cc) {
        return;
      }
      setArea(area, areaContents[area]);
    });
}

/** overwrites content of a signle area */
function setArea(area,content) {
  if(content == null){
    $('#' + area).html('');
    $('#r' + area).css('z-index', '');
    return;
  }
  $('#' + area).html(content);
  const parentArea = $('#r' + area);
  parentArea.css(
    'z-index',
    content.includes('id="reactDrop"') ? '4000' : ''
  );
}

function GetReactionButton(id, emoji, ttId, tooltip) {
  return `
		<button type="button" id="${id}">
			${emoji}
			<p id="${ttId}" class="tooltipItem">${tooltip}</p>
		</button>
	`;
}

function setAddFavEvents() {
  Events.updateClick('#addFav', async function () {
    if ($(this).is(':disabled')) return;

    console.log('[script::setAddFavEvents]','addFav clicked');
    $('#addFav').attr('disabled', true);
    if (settings.e6_user?.trim() > '' && settings.e6_api?.trim() > '') {
      appState.e6.overrideUpdate = true;
      await e6Api.setPostFavourite(
        settings.e6_api,
        settings.e6_user,
        appState.lastPostId
      );
      await e6_Update();
    }
    appState.overrideUpdate = true;
  });
}

function setbImgEvents() {
  /*
		$("#bImg").on('load',function (){
		console.log("test");
		elem.style.visibility = "visible";
		});*/
}

function setbVideoEvents() {
  Events.updateOn('#bVid', 'loadeddata', function () {
    log.info("setbVideoEvents", "video loaded data", {
      readyState: this.readyState,
      duration: this.duration,
    });
    console.log('[script::setbVideoEvents]','video loaded data');
    DomUtils.setVisible('#bVid');
    DomUtils.setHidden('#bImg');
    if (settings.autoplay === 'true') {
      this.play().catch(() => {});
    }
  });

  Events.updateOn('#bVid', 'canplay', function () {
    DomUtils.setVisible('#bVid');
    DomUtils.setHidden('#bImg');
    if (settings.autoplay === 'true' && this.paused) {
      this.play().catch(() => {});
    }
  });

  Events.updateOn('#bVid', 'volumechange', function () {
    appState.style.video.volume = this.volume;
    appState.style.video.muted = this.muted;
    refreshDebugInfo();
  });

  Events.updateOn('#bVid', 'play', refreshDebugInfo);
  Events.updateOn('#bVid', 'pause', refreshDebugInfo);
  Events.updateOn('#bVid', 'timeupdate', refreshDebugInfo);
  Events.updateOn('#bVid', 'error', function () {
    log.error("setbVideoEvents", "video playback error", {
      code: this.error?.code,
      message: this.error?.message,
    });
    refreshDebugInfo();
  });

  Events.updateClick('#bVid', function () {
    console.log('[script::setbVideoEvents]','video clicked');
    if (settings.videocontrols === 'noUI')
      this.paused ? this.play() : this.pause();
  });
}

function setReactDropdownEvents() {
  Events.updateClick('#btn_reactDD', function () {
    console.log('[script::setReactDropdownEvents]','reactDropDown clicked');
    if ($('#reactDD').css('visibility') === 'hidden') {
      DomUtils.setVisible('#reactDD');
      HandleDDScrollBtns();
    } else {
      DomUtils.setHidden('#reactDD');
      HideDDScrollbtns();
    }
  });

  /*
	document.getElementById("reactDD_scroll");
	if(elem)
	elem.addEventListener("mouseenter",function(){
	document.getElementById("reactDD_scroll").focus();
	console.log("focus dd scroll");
	});*/

  $('.reactDD_litxt').each(function (event) {
    this.removeEventListener('click', () => reactDDButtonClickEvent(this));
    this.addEventListener('click', () => reactDDButtonClickEvent(this));
  });

  Events.updateOn('#reactDD_scroll', 'scroll', function () {
    HandleDDScrollBtns();
  });

  const scrollContainer = document.getElementById('reactDD_scroll');
  setupScrollButton(
    $('#reactDD_scrollBtn_up'),
    scrollContainer,
    -settings.scrollspeed
  );
  setupScrollButton(
    $('#reactDD_scrollBtn_down'),
    scrollContainer,
    settings.scrollspeed
  );
}

function reactDDButtonClickEvent(element) {
  console.log('[script::reactDDButtonClickEvent]','reactDD_litxt clicked');

  $('#btn_reactDD_value').html(element.innerHTML);
  DomUtils.setHidden('#reactDD');
  HideDDScrollbtns();
}

function setupScrollButton(button, scrollContainer, scrollspeed) {
  let scrollInterval = null;

  button.off('hover');
  button.hover(
    function () {
      scrollInterval = setInterval(function () {
        scrollContainer.scrollBy(0, scrollspeed);
      }, 10);
    },
    function () {
      clearInterval(scrollInterval);
    }
  );
}

function setReactButtonsEvents() {
  if (!settings.reactPos || settings.reactPos == areaNames.na) {
    return;
  }
  if (!WalltakerApi.IsAPIKeyValid(settings.api_key)) {
    return;
  }

  reactButttons.forEach((btn) => {
    Events.updateClick('#' + btn.id, () => postReaction(btn.reactID));
  });
}


function HandleTooltip(jqItemName, jqToolTipName) {
  if (!settings.showTooltips) {
    return;
  }
  $(jqItemName).off('mouseenter');
  $(jqItemName).mouseenter(function () {
    DomUtils.setVisible(jqToolTipName);
  });

  $(jqItemName).off('mouseleave');
  $(jqItemName).mouseleave(function () {
    DomUtils.setCollapsed(jqToolTipName);
  });
}

function HideDDScrollbtns() {
  DomUtils.setHidden('#reactDD_scrollBtn_up');
  DomUtils.setHidden('#reactDD_scrollBtn_down');
}

function HandleDDScrollBtns() {
  const scrollContainer = document.getElementById('reactDD_scroll');
  const scrollTop = scrollContainer.scrollTop;
  const scrollBottom =
    scrollContainer.scrollHeight - scrollTop - scrollContainer.clientHeight;

  DomUtils.setVisibility('#reactDD_scrollBtn_up', scrollTop == 0 ? 'hidden' : 'visible');
  DomUtils.setVisibility(
    '#reactDD_scrollBtn_down',
    scrollBottom < 1 ? 'hidden' : 'visible'
  );
}

function refreshDebugView() {
  if (!settings.debug) return;

  setArea(areaNames.cl, debug.generateView());
}

async function e6_Update() {
  console.log('[script::e6_Update]',`Updating e6 data for user: ${settings.e6_user}`);

  
  console.log('[script::e6_Update]', 'getting md5 of last url ' + appState.lastUrl);
  const md5 = getMd5(appState.lastUrl);
  console.log(`[script::e6_Update] MD5 of last URL: ${md5}`);
  appState.currentMd5 = md5;
  refreshDebugInfo();
  refreshDebugView();

  // Early return if e6 is disabled
  if (!appState.e6.isEnabled(settings, areaNames)) {
    console.log('[script::e6_Update]', 'e6 is disabled, skipping update...');
    return;
  }

  if (!appState.e6.hasPostChanged(settings, md5)) {
    console.log('[script::e6_Update]', 'e6 post has not changed, skipping update...');
    return;
  }
  //TODO: check if last and current md5 are the same
  appState.e6.overrideUpdate = false;

  console.log('[script::e6_Update]', 'updating e6 userdata for: ' + settings.e6_user);
  try {
    const e6Data = await e6Api.getPostInfo(
      md5,
      settings.e6_user,
      settings.e6_api
    );
    appState.e6.connectionSuccess = e6Data !== null;
    const post = Array.isArray(e6Data) ? e6Data[0] : e6Data?.posts?.[0];
    if (post) {
      setE6Info(post);
      debug.clearError('e6');
      refreshDebugView();
    } else {
      console.log('[script::e6_Update]', 'No e6 data found, disabling UI...');
      appState.e6.isFavorited = null;
      refreshDebugInfo();
      refreshDebugView();
      //disable button
      $('#addFav').attr('disabled', true);
      $('#addFav').html(getAddFavHtml('noData'));
    }
  } catch (error) {
    console.error('[script::e6_Update]', 'Error updating e6 data:', error);
    appState.e6.connectionSuccess = false;
    debug.setError('e6', error);
    refreshDebugInfo();
    refreshDebugView();
    //disavle button
    $('#addFav').attr('disabled', true);
    $('#addFav').html(error);
  }
}

function getAddFavHtml(state) {
  return appState.e6.getFavoriteHtml(state);
}

function setE6Info(data) {
  console.log('setting e6 info');
  const state = appState.e6.applyPost(settings, data);
  refreshDebugInfo();

  $('#addFav').attr('disabled', false);
  $('#addFav').html(getAddFavHtml(state));
  console.log(`[e6] Post ID: ${data.id}, Favorited: ${data.stats.is_favorited}`);
  appState.lastPostId = data.id;
}

function proccessSetterSetBy(userData, username) {
  const friendStatus = `<i id="friendIcon" class="fa-solid fa-xs fa-heart ${userData?.friend ? '' : 'transparent '}"></i>`;
  const name = userData?.self ? 'you' : username || 'anon';
  const onlineStatus = `<i id="userOnlineIcon" class="fas fa-circle fa-pull-left fa-xs ${userData?.online ? 'online' : 'transparent'}"></i>`

  const userIcon = `<i id="userIcon" class="fa-solid fa-user userIcon"></i>`;
  const anonIcon = `<i id="anonIcon" class="fa-solid fa-user-secret userIcon"></i>`;

  const showText = false;

  const icon = userIcon || anonIcon;

  $('#setBy').html(
    `${icon}${friendStatus}${
      showText ? ' set_by:' : ''
    } ${name}${onlineStatus}`
  );
}

function processSetterLinkInfos(userData) {
  if (!settings.setterInfoPos || settings.setterInfoPos == areaNames.na) return;
  if (!userData || !userData.links) return;
  const setterElement = $('#SetterInfo').html('');

  var elInfo = $(`
		<p id="LinksHeader" class='text'> 
			<i id="linkIcon" class="fas fa-link fa-lg"></i> 
			<span id="linkCounter" class="counter">${userData.links.length}</span>
			<i id="messageIcon" class="fa-solid fa-message transparent"></i>
			<span id="messageCounter" class="counter" hidden></span>
		</p>`);

  // clear element and edd info text
  setterElement.append(elInfo);

  const treeElement = $(
    `<ul id="LinkTree" ${appState.linksCollapsed ? 'hidden' : ''}></ul>`
  );
  setterElement.append(treeElement);

  //add link list and count messages and types
  const { messageCounter, messageTypes } = userData.links.reduce(
    (acc, link) => {
      const symbol = reacts[link.response_type] ?? '';
      const response = link.response_text ?? '';

      if (symbol || response) acc.messageCounter++;
      if (symbol)
        acc.messageTypes[symbol] = (acc.messageTypes[symbol] || 0) + 1;

      const linkElement = $(`
				<li class="setterLink">
					<div class="text linkRow">
						<i class="fas fa-circle link-circle ${
              link.online ? 'online' : 'transparent'
            }"></i>
						<span class="linkNumber">
							<span">${link.id}</span>
						</span>
						<p class="linkText" ><span class="text">${symbol} ${response}</span></p>
					</div>
				</li>`);
      treeElement.append(linkElement);
      return acc;
    },
    { messageCounter: 0, messageTypes: {} }
  );

  if (messageCounter > 0) {
    let msg = '';
    if (Object.keys(messageTypes).length > 1)
      msg = messageCounter > 1 ? messageCounter + '|' : '';

    Object.entries(messageTypes)
      .filter(([key, value]) => key > '')
      .map(([key, value]) => {
        msg += `${value > 1 ? value : ''}${key}`;
      })
      .join(' ');

    $('#messageCounter').html(msg);
    $('#messageCounter').attr('hidden', false);

    //$("#messageIcon").attr("hidden", false);
    $('#messageIcon').removeClass('transparent');
  }
}

//sends POST to Website and passes data to setNewPost
function postReaction(reactType) {
  const txt =
    appState.reactPacks.length > 0 ? $('#btn_reactDD_value').html() : '';
  void walltakerApi.PostReaction(
    settings.linkID,
    reactType,
    txt,
    settings.api_key,
    (response, data) => {
      appState.overrideUpdate = true;
      if (data?.success) setNewPost(data);
    }
  );

  console.log('ractPacks:' + appState.reactPacks.length);
}

