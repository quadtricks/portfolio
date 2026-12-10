# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Contact enquiries

The contact form posts to the site's own `/api/enquiry` route, which sends the email through Gmail SMTP with [Nodemailer](https://nodemailer.com/). It delivers to `info.quadtricks@gmail.com` (or `ENQUIRY_TO_EMAIL`) with the subject `New Project Enquiry – [Visitor Name]`, and sets Reply-To to the visitor so you can answer directly. SMTP credentials stay on the server; never put them in a `VITE_` variable.

1. On the sending Google account, turn on 2-Step Verification and create an App Password at https://myaccount.google.com/apppasswords.
2. Copy `.env.example` to `.env` and set `SMTP_USER` (the Gmail address) and `SMTP_PASS` (the 16-character app password). Do not commit `.env`.
3. In production, add the same `SMTP_*` and `ENQUIRY_TO_EMAIL` values as server environment variables/secrets on your host.
4. Run `npm run dev`, submit the form, and confirm the message arrives.

The UI validates required fields, blocks duplicate submissions while a request is in progress, includes a hidden honeypot field for basic bot filtering, and gives visitors clear loading, success, and failure feedback.

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
