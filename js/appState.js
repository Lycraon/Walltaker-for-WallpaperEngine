/** @format */

import { settings } from "./settings.js";
import { E6AppState } from "./e6.js";

export class StyleAppState {
	reloadColors = true;
	bOpacity = 1;
	video = {
		volume: null,
		muted: null,
	};

	constructor(settings) {
		this.bOpacity = settings.background_opacity;
	}
}

export class WalltakerSocketAppState {
	socket = null;
	reconnect = null;
	reconnectDelay = 5000;
	intent = null;
	subscriptionIdentifier = null;
	watchedUser = null;
}

export class AppState {
	lastUrl = "";
	currentMediaKey = null;
	currentMediaUrl = "";
	lastSetBy = "";
	lastResponseType = "";
	lastResponseText = "";
	lastCanvas = "";
	lastLinkData = null;
	lastPostId = "";
	currentMd5 = null;
	currentMediaType = null;
	currentMediaFileType = null;
	overrideUpdate = false;
	reactPacks = [];
	linksCollapsed = true;
	isLinksHeaderClicked = false;
	init = false;

	constructor(settings) {
		this.reactPacks = [...settings.reactPacks];
	}

	addExtension(name, extension) {
		extension.appState = this;
		this[name] = extension;
		return extension;
	}
}
export const appState = new AppState(settings);
appState.addExtension("e6", new E6AppState(settings));
appState.addExtension("style", new StyleAppState(settings));
appState.addExtension("walltakerSocket", new WalltakerSocketAppState(settings));
