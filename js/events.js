import { appState } from "./appState.js";
import { Logger } from "./logger.js";

const log = new Logger("events");

export class Events {
  constructor() {
    this.dependencies = new Map();
  }

  register(name, setup) {
    this.dependencies.set(name, setup);
    return this;
  }

  init() {
    jQuery(document).ready(() => {
      this.dependencies.forEach((setup) => setup());

      $(document).off("click", "#LinksHeader");
      $(document).on("click", "#LinksHeader", (event) => {
        event.preventDefault();
        appState.linksCollapsed = !appState.linksCollapsed;
        log.info("LinksHeader", "clicked", {
          collapsed: appState.linksCollapsed,
        });
        $("#LinkTree").attr("hidden", appState.linksCollapsed);
      });
    });
  }

  static updateOn(elementName, event, callback = () => {}) {
    $(elementName).off(event);
    $(elementName).on(event, callback);
  }

  static updateClick(elementName, callback = () => {}) {
    Events.updateOn(elementName, 'click', callback);
  }

  static updateDynamic(elementName, event, callback = () => {}) {
    $(document).off(event, elementName);
    $(document).on(event, elementName, callback);
  }
}
