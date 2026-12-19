$(function () {
  IDPS.auth.session().done(function () { location.replace('app.html'); });   // already signed in
  lucide.createIcons();
  $('#togglePw').on('click', function () {
    var p = $('#password'), show = p.attr('type') === 'password';
    p.attr('type', show ? 'text' : 'password');
    $(this).html('<i data-lucide="' + (show ? 'eye-off' : 'eye') + '" class="w-4 h-4"></i>'); lucide.createIcons();
  });
  function busy(on) { $('#loginBtn').prop('disabled', on); $('#spin').toggleClass('hidden', !on); $('#loginTxt').text(on ? 'Signing in' : 'Sign in to ERP'); }
  function fail(msg) { busy(false); $('#err').text(msg || 'Could not sign in. Check your details and try again.').removeClass('hidden'); $('#loginForm').removeClass('shake').width(); $('#loginForm').addClass('shake'); }

  $('#loginForm').on('submit', function (e) {
    e.preventDefault(); $('#err').addClass('hidden'); busy(true);
    IDPS.auth.login($('#email').val().trim(), $('#password').val())   // PHP: POST login.php
      .done(function () { $('body').addClass('leaving'); setTimeout(function () { location.href = 'app.html#dashboard'; }, 500); })
      .fail(fail);
  });
});
