/*
 * Pocketbook settings. The only file you need to edit on the website side.
 *
 * API_URL     Web app URL from your Apps Script deployment (ends with /exec).
 *             Leave it empty to run on sample data kept in this browser.
 * API_KEY     The same secret you set as API_KEY in apps-script/Code.gs.
 * OWNER_NAME  Used in the greeting.
 * CURRENCY    Your base currency, e.g. IDR. Reports and totals use it. Accounts
 *             can hold other currencies (USD, SGD…), converted with the rates
 *             in Settings, which you can type in or update from the internet.
 * SETUP_WIZARD true shows a 4-step setup the first time someone opens the app
 *             (name, where data lives, first account, category template).
 *             Keep it false for a public demo. Everything here can also be
 *             changed later inside the app, in Settings.
 * LOCALE      Number format, e.g. 'en-US' (1,250,000) or 'id-ID' (1.250.000).
 *
 * Optional starter lists. Used for demo data and for a brand-new Google Sheet.
 * After that, edit categories and accounts inside the app (Plan screen).
 *   CATEGORIES: [ [name, 'income' | 'expense', 'Income' | 'Needs' | 'Wants' | 'Savings', '#hexcolour', 'note'], ... ]
 *   ACCOUNTS:   [ { name:'BCA Debit', type:'Debit / bank', issuer:'BCA', network:'GPN', last4:'4417', color:'#3e6fe6' },
 *                 { name:'BCA Visa', type:'Credit card', issuer:'BCA', network:'Visa', limit:15000000, statement_day:18, due_day:3 } ]
 *               Types: 'Debit / bank', 'Savings', 'Credit card', 'E-wallet', 'Cash', 'Paylater'
 *
 * Note: this file is public on GitHub Pages, so the key is a light lock, not a
 * password. Use a long random key and read "Privacy" in the README.
 */
window.APP_CONFIG = {
  API_URL: '/api',
  API_KEY: '',
  OWNER_NAME: 'there',
  CURRENCY: 'IDR',
  LOCALE: 'id-ID',
  CONSULT: { NAME: 'Rifi', WHATSAPP: '6281289241512', ROLE: 'Money companion · Pocketbook' },
  SETUP_WIZARD: true,
  CLOUD: true,       // Pocketbook Cloud: sign in with email, data in Cloudflare D1
  INVITE: true,      // sign-up asks for the invite code you give out

  // Demo only: sample data covers Jan 2024 to Dec 2025, viewed as of this date.
  DEMO_AS_OF: '2025-12-28',
  EMPTY_YEAR: 2026

  // CATEGORIES: [ ['Salary','income','Income','#3da66a','Paid on the 25th'], ['Food','expense','Needs','#eb6e37',''] ],
  // ACCOUNTS: [ { name:'BCA Debit', type:'Debit / bank', issuer:'BCA' }, { name:'BCA Visa', type:'Credit card', issuer:'BCA', limit:15000000, statement_day:18, due_day:3 } ]
};
