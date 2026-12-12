import { areaNames } from "./areas.js";

//Default-Settings
export const settings = {
	overrideURL: "", // Put an Url here to only show this url (must be link to picture/video (static pages on e621))
	volume: "1",
	serverURL: "https://www.walltaker.com",
	mediaProxyURL: "",
	linkID: "",
	api_key: "",
	textColor: "255 255 255",
	background_color: "0 0 0",
	background_opacity: "1",
	fontSize: "100%", //x-small,small, medium, large or px / em / %
	objfit: "contain",
	videocontrols: "full",
	loop: "true",
	autoplay: "true",
	textPos: areaNames.topL,
	reactPos: areaNames.topC,
	reactPacks: [], //! only use strings ! !overrides WE settings!
	showTooltips: "true",
	showSetterData: "true",
	listSetterLinks: "true",
	responsePos: areaNames.topC,
	setterInfoPos: areaNames.botL,
	maxAreaWidth: "20vw",
	zoom_w: "100", //%
	zoom_h: "100", //%
	canv_x: "0", //px
	canv_y: "0", //px
	scrollspeed: "4",
	e6_Pos: areaNames.topL,
	e6_user: "",
	e6_api: "",
	debug: false,
	dev: false,
};
