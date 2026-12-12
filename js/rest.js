export class RestApi {
  constructor(url) {
    this.url = url;
  }

  static async Request(
    url,
    endpoint,
    method = "GET",
    headers = {},
    queryParams = null,
    body = null,
    data = null,
    onSuccess = () => {},
    onError = () => {}
  ) {
    const queryString = queryParams ? "?" + $.param(queryParams) : "";
    const requestUrl = `${url}${endpoint}${queryString}`;
    const options = {
      url: requestUrl,
      method,
      headers,
      crossDomain: true,
      dataType: "json",
      success: (data, textStatus) => onSuccess(textStatus, data),
      error: (jqXHR, textStatus, errorThrown) => {
        onError(errorThrown);
      },
    };

    if (data) {
      options.data = JSON.stringify(data);
      options.contentType = "application/json";
    }

    if (body) {
      options.data = JSON.stringify(body);
      options.contentType = "application/json";
    }

    return new Promise((resolve, reject) => {
      $.ajax(options)
        .done((response) => resolve(response))
        .fail((jqXHR, textStatus, errorThrown) =>
          reject(
            new Error(
              `API request failed: ${textStatus} ${errorThrown.toString()}`
            )
          )
        );
    });
  }

  async Request(
    endpoint,
    method = "GET",
    headers = {},
    queryParams = null,
    body = null,
    data = null,
    onSuccess = () => {},
    onError = () => {}
  ) {
    return await RestApi.Request(
      this.url,
      endpoint,
      method,
      headers,
      queryParams,
      body,
      data,
      onSuccess,
      onError
    );
  }

  async GetJson_Request(
    endpoint,
    method = "GET",
    headers = {},
    queryParams = null,
    body = null,
    onSuccess = () => {},
    onError = () => {}
  ) {
    return await this.Request(
      endpoint,
      method,
      headers,
      queryParams,
      body,
      onSuccess,
      onError
    );
  }
}
