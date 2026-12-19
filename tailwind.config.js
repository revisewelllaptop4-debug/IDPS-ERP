module.exports = {
  content: ['./*.html', './app.js', './auth.js', './api.js', './config.js', './login.js', './mock.js'],
  theme: { extend: {
    fontFamily: { sans: ['"IDPS Numerals"', '"Source Serif Variable"', 'Georgia', 'serif'], display: ['"IDPS Numerals"', '"Cormorant Garamond Variable"', 'Georgia', 'serif'], figures: ['"Libre Baskerville Variable"', 'Georgia', 'serif'] },
    colors: {
      forest: { 50:'#eef8f2', 100:'#d9f0e4', 200:'#b0dec6', 600:'#009650', 700:'#008040', 800:'#0f3a6b', 900:'#0a2c52', 950:'#061e3a' },
      gold: { 300:'#f7e3a0', 400:'#f0cf5f', 500:'#d9b43a' },
      paper: '#f4f7fa'
    }
  }}
};
