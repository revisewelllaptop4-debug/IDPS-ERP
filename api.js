/* ===== API LAYER: every data call goes through here. With USE_MOCK it returns sample data from mock.js,
   otherwise it calls the PHP file in /api (same URLs listed in config.js). ===== */
IDPS.api = (function () {
  var C = IDPS;
  function call(method, url, data) {
    if (C.USE_MOCK) {
      var d = $.Deferred();
      setTimeout(function () { d.resolve(method === 'GET' ? C.mock(url, (C.S || {}).role) : (C.mockPost ? C.mockPost(url, data, (C.S || {}).role) : { ok: true })); }, method === 'GET' ? 600 : 450);
      return d.promise();
    }
    return $.ajax({ url: C.API_BASE + url, method: method, data: data, dataType: 'json', headers: { 'X-CSRF-Token': (C.S || {}).csrf } })
      .fail(function (x) { if (x.status === 401) location.href = 'index.html'; });   // PHP session expired
  }
  return {
    get: function (url) { return call('GET', url); },
    post: function (url, data) { return call('POST', url, data); }
  };
})();
