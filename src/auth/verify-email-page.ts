// The page the browser shows after a click on the link in the verification
// email. The user returns to the app by themself, so it only says what happened.
export function verifyEmailPage(isVerified: boolean): string {
  const heading = isVerified ? 'Din e-mail er bekræftet' : 'Linket virker ikke';
  const message = isVerified
    ? 'Din konto er aktiveret. Gå tilbage til SeenIt-appen og log ind.'
    : 'Linket er udløbet eller allerede brugt. Bed om et nyt link i SeenIt-appen.';

  return `<!DOCTYPE html>
<html lang="da">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${heading} – SeenIt</title>
    <style>
      body { font-family: system-ui, sans-serif; margin: 0; padding: 48px 24px; background: #f7f8fa; color: #1c1d22; }
      main { max-width: 480px; margin: 0 auto; }
      .brand { color: #5046e5; font-size: 28px; font-weight: 700; margin: 0 0 32px; }
      h1 { font-size: 32px; margin: 0 0 16px; }
      p { font-size: 18px; line-height: 1.5; }
    </style>
  </head>
  <body>
    <main>
      <p class="brand">SeenIt</p>
      <h1>${heading}</h1>
      <p>${message}</p>
    </main>
  </body>
</html>`;
}
