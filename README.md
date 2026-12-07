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

The contact form uses [EmailJS](https://www.emailjs.com/) in the browser. It delivers to `info.quadtricks@gmail.com` and sends the visitor's name, email, company, selected service, message, and `New Project Enquiry – [Visitor Name]` subject to the configured template. EmailJS public keys are intended for browser use; never add SMTP credentials or private API keys to a `VITE_` variable.

1. Copy `.env.example` to `.env` (the supplied EmailJS service, template, and public-key values are included). Do not commit `.env`.
2. In EmailJS template `template_18utwpe`, set the recipient to `info.quadtricks@gmail.com`, or set its **To Email** field to `{{to_email}}`.
3. Use these template variables: `subject`, `from_name`, `from_email`, `name`, `email`, `company`, `service`, and `message`.
4. Run `npm run dev`, submit the form, and confirm the message arrives at `info.quadtricks@gmail.com`.

The UI validates required fields, blocks duplicate submissions while a request is in progress, includes a hidden honeypot field for basic bot filtering, and gives visitors clear loading, success, and failure feedback.

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
