import { appState } from "./appState.js";
import { Logger } from "./logger.js";

const log = new Logger("events");

export class Events {
  constructor(dependencies) {
    this.dependencies = dependencies;
  }

  init() {
    jQuery(document).ready(() => {
      this.dependencies.setAddFavEvents();
      this.dependencies.setbImgEvents();
      this.dependencies.setbVideoEvents();
      this.dependencies.setReactDropdownEvents();
      this.dependencies.setReactButtonsEvents();

      $(document).on("click", "#LinksHeader", () => {
        appState.linksCollapsed = !appState.linksCollapsed;
        log.info("LinksHeader", "clicked", {
          collapsed: appState.linksCollapsed,
        });
        $("#LinkTree").attr("hidden", appState.linksCollapsed);
      });
    });
  }
}
