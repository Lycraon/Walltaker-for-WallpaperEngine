/** @format */

//all area names
export const areaNames = {
	na: "none",
	topL: "top-left",
	topC: "top-center",
	topR: "top-right",
	botL: "bottom-left",
	botC: "bottom-center",
	botR: "bottom-right",
	cc: "canvas",
	cl: "center-left",
	cr: "center-right",
};
export const areas = Object.keys(areaNames).map((key) => areaNames[key]);
