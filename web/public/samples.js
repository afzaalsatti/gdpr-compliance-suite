// Deliberately non-compliant demo content shown as sample results (excluded via .gdprignore).
window.GDPR_SAMPLES = {
  html: `<!doctype html><html lang="de"><head><title>Muster Bäckerei Onlineshop</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lora">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-DEMO"></script>
<script>gtag('config','G-DEMO');</script><script>fbq('init','1234');</script></head><body>
<div class="cookie-notice"><p>Wir verwenden Cookies, um Ihr Erlebnis zu verbessern.</p><button>Alle akzeptieren</button><a href="#">Einstellungen</a></div>
<iframe src="https://www.youtube.com/embed/demo"></iframe>
<form action="/newsletter" method="post"><input type="email" name="email"><label><input type="checkbox" name="newsletter" checked> Angebote per E-Mail</label><button>Anmelden</button></form>
<footer><a href="/datenschutz">Datenschutz</a></footer></body></html>`,
  code: `import ReactGA from 'react-ga4';
import { useState } from 'react';

export function Signup({ user }) {
  const [newsletter, setNewsletter] = useState(true);
  console.log('signup', user.email, user.password);
  localStorage.setItem('userEmail', user.email);
  fetch('http://api.partner-shop.com/leads', { method: 'POST' });
  return (
    <form>
      <link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet" />
      <input type="checkbox" name="newsletter" defaultChecked /> Newsletter
      <iframe src="https://www.youtube.com/embed/intro" />
    </form>
  );
}`
};
