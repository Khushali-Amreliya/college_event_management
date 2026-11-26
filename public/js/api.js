// Shared API helper used by the student website and admin dashboard.
window.CampusAPI = {
  getToken: function () { return localStorage.getItem("campusToken"); },
  setSession: function (data) {
    localStorage.setItem("campusToken", data.token);
    localStorage.setItem("campusCurrentUser", JSON.stringify(data.user));
  },
  clearSession: function () {
    localStorage.removeItem("campusToken");
    localStorage.removeItem("campusCurrentUser");
  },
  request: function (options) {
    const headers = options.headers || {};
    const token = this.getToken();
    if (token) headers.Authorization = "Bearer " + token;
    return $.ajax({
      url: options.url,
      method: options.method || "GET",
      data: options.data ? JSON.stringify(options.data) : undefined,
      contentType: "application/json",
      dataType: "json",
      headers: headers
    });
  }
};
