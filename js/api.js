import { RestApi } from "./rest.js";

export class WalltakerApi {
  static API_KEY_LENGTH = 8;
  static DEFAULT_SERVER_URL = "https://www.walltaker.com";

  constructor(appInfo) {
    console.log("setting up wt api " + appInfo.name + " " + appInfo.version);
    this.appInfo = appInfo;
    this.clientHeaders = {
      [appInfo.name]: appInfo.version,
    };
    this.restApi = new RestApi(
      WalltakerApi.GetApiUrl(WalltakerApi.DEFAULT_SERVER_URL)
    );
  }

  static NormalizeServerUrl(url) {
    const fallback = WalltakerApi.DEFAULT_SERVER_URL;
    const rawUrl = url?.trim() || fallback;

    try {
      const parsed = new URL(rawUrl);
      parsed.pathname = parsed.pathname.replace(/\/+$/, "");
      parsed.search = "";
      parsed.hash = "";
      return parsed.toString().replace(/\/+$/, "");
    } catch (error) {
      console.error("Invalid Walltaker server URL, using default:", error);
      return fallback;
    }
  }

  static GetApiUrl(serverUrl) {
    return `${WalltakerApi.NormalizeServerUrl(serverUrl)}/api`;
  }

  static GetCableUrl(serverUrl) {
    const baseUrl = WalltakerApi.NormalizeServerUrl(serverUrl);
    const cableUrl = new URL(`${baseUrl}/cable`);
    cableUrl.protocol = cableUrl.protocol === "http:" ? "ws:" : "wss:";
    return cableUrl.toString();
  }

  static IsAPIKeyValid(apiKey) {
    return apiKey?.trim()?.length === WalltakerApi.API_KEY_LENGTH;
  }

  SetServerUrl(serverUrl) {
    this.restApi.url = WalltakerApi.GetApiUrl(serverUrl);
  }

  async Request(
    endpoint,
    method = "GET",
    queryParams = {},
    body = null,
    data = null,
    onSuccess = () => {},
    onError = () => {}
  ) {
    return await this.restApi.Request(
      endpoint,
      method,
      this.clientHeaders,
      queryParams,
      body,
      data,
      onSuccess,
      onError
    );
  }

  async PostReaction(
    linkID,
    reactType,
    reactText,
    apiKey,
    onSuccess = () => {},
    onError = () => {}
  ) {
    if (!WalltakerApi.IsAPIKeyValid(apiKey)) {
      console.error("Can't post reaction API-key is invalid!");
      return;
    }

    await this.Request(
      `/links/${linkID}/response.json`,
      "POST",
      null,
      null,
      {
        api_key: apiKey,
        type: reactType.toString(),
        text: reactText,
      },
      onSuccess,
      onError
    );
  }
}
