import { RestApi } from "./rest.js";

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
