import { RestApi } from "./rest.js";

export class E6AppState {
  appState = null;
  lastMd5 = null;
  lastUser = null;
  lastApiKey = null;
  overrideUpdate = false;
  isFavorited = null;
  connectionSuccess = null;

  isEnabled(settings, areaNames) {
    return (
      settings.e6_Pos &&
      settings.e6_Pos !== areaNames.na &&
      settings.e6_user &&
      settings.e6_api
    );
  }

  hasPostChanged(settings, md5) {
    return (
      !this.lastMd5 ||
      this.lastMd5 !== md5 ||
      this.lastUser !== settings.e6_user ||
      this.lastApiKey !== settings.e6_api ||
      this.overrideUpdate === true
    );
  }

  applyPost(settings, data) {
    this.lastMd5 = data.files.meta.md5;
    this.appState.currentMd5 = data.files.meta.md5;
    this.lastUser = settings.e6_user;
    this.lastApiKey = settings.e6_api;
    this.isFavorited = data.stats.is_favorited;
    this.appState.lastPostId = data.id;
    return data.stats.is_favorited ? 'isFav' : 'addFav';
  }

  getFavoriteHtml(state) {
    const addFavIcon = 'fa-regular fa-star';
    const isFavIcon = 'fa-solid fa-star';
    const loadFavIcon = 'fa-solid fa-spinner fa-spin-pulse fa-spin-reverse';

    switch (state) {
      case 'loading':
        return `<i class="${loadFavIcon}"></i>`;
      case 'isFav':
        return `<i class="${isFavIcon} fav"></i>`;
      case 'addFav':
        return `<i class="${addFavIcon} addFav"></i>`;
      case 'noData':
        return '<i class="fa-solid fa-xmark"></i>';
      case 'disabled':
        return `<i class="${addFavIcon} disabled"></i>`;
      default:
        return '<i class=""></i>';
    }
  }
}

export class E6Api {
  static url = "https://e621.net";

  restApi = new RestApi(E6Api.url);

  constructor(appInfo) {
    console.log("setting up e6 api " + appInfo.name + " " + appInfo.version);
    this.appInfo = appInfo;
    this.clientHeaders = {
      "User-Agent": `${appInfo.nameLong}/${appInfo.version} (by Lycraon)`,
      "_client": `${appInfo.nameLong}/${appInfo.version} (by Lycraon)`,
      "Client-Name": appInfo.nameLong,
      "Client-Version": appInfo.version,
      "Client-Author": "lycraon",
    };
  }

  getHeaders(username, apiKey) {
    return {
      ...this.clientHeaders,
      Authorization: "Basic " + btoa(`${username}:${apiKey}`),
    };
  }

  async getPostInfo(md5, username, api) {
    console.log(`Fetching data for post (md5): ${md5}`);
    try {
      return await this.request("/posts.json", "GET", username, api, null, {
        limit: 1,
        tags: "md5:" + md5,
      });
    } catch (error) {
      console.error("Failed to fetch e6 post info:", error);
      return null;
    }
  }

  async setPostFavourite(api, username, postId) {
    if (!postId?.toString().trim()) {
      console.error("Tried to set post as favorite, but post ID was empty.");
      return;
    }

    try {
      await this.request(
        "/favorites.json",
        "POST",
        username,
        api,
        {},
        { post_id: postId }
      );
    } catch (error) {
      console.error("Failed to set post as favorite:", error);
      return;
    }

    console.log(`Post ${postId} set as favorite`);
  }

  async request(endpoint, method = "GET", username, api, body = null, params = {}) {
    if (!username?.trim() || !api?.trim()) {
      console.error(
        "e6 request was called but username or api key was empty, skipping fetch"
      );
      return null;
    }

    return await this.restApi.GetJson_Request(
      endpoint,
      method,
      this.getHeaders(username, api),
      params,
      body
    );
  }
}
