/* ===== AUTH: works in two modes. IDPS.USE_MOCK = true runs on sample data (no server). false talks to PHP (api/*.php). ===== */
IDPS.auth = (function () {
  var C = IDPS;
  function stored() { try { return JSON.parse(sessionStorage.getItem('idps')); } catch (e) { return null; } }
  function store(s) { try { sessionStorage.setItem('idps', JSON.stringify(s)); } catch (e) {} }
  function done(v) { return $.Deferred().resolve(v).promise(); }
  function fail(v) { return $.Deferred().reject(v).promise(); }
  return {
    /* Resolves { user:{name,email}, role, csrf }. Rejects when nobody is signed in.
       PHP: GET session.php (returns 401 when the PHP session has expired) */
    session: function () {
      if (C.USE_MOCK) { var s = stored(); return s ? done(s) : fail(); }
      return $.ajax({ url: C.API_BASE + 'session.php', dataType: 'json' });
    },
    /* Resolves on success, rejects with an error message string.
       PHP: POST login.php  { email, password }  ->  { ok:true } or { ok:false, error:'...' } */
    login: function (email, password) {
      var d = $.Deferred();
      if (C.USE_MOCK) {
        setTimeout(function () {
          if (!email || !password) return d.reject('Enter your email and password.');
          var u = C.LOGINS[email.toLowerCase()];                                   // each role has its own email + password (see LOGINS in config.js)
          if (!u || u.password !== password) return d.reject('Incorrect email or password.');
          store({ user: { name: u.name, email: email.toLowerCase() }, role: u.role, csrf: 'mock' }); d.resolve();
        }, 900);
      } else {
        $.ajax({ url: C.API_BASE + 'login.php', method: 'POST', contentType: 'application/json', dataType: 'json', data: JSON.stringify({ email: email, password: password }) })
          .done(function (r) { r.ok ? d.resolve() : d.reject(r.error); })
          .fail(function (x) { d.reject(x.responseJSON && x.responseJSON.error); });
      }
      return d.promise();
    },
    /* PHP: POST logout.php */
    logout: function () {
      if (C.USE_MOCK) { try { sessionStorage.removeItem('idps'); } catch (e) {} return done(); }
      return $.ajax({ url: C.API_BASE + 'logout.php', method: 'POST', headers: { 'X-CSRF-Token': (C.S || {}).csrf } });
    }
  };
})();
