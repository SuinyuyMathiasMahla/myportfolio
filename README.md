# Portfolio and Admin CMS

This project runs a public portfolio, a separate admin dashboard and a small local content API.

## Run locally

```sh
npm install
npm run dev
```

- Public portfolio: http://localhost:5173
- About page: http://localhost:5173/about.html
- All projects: http://localhost:5173/projects.html
- Admin CMS: http://localhost:5174
- Content API: http://127.0.0.1:5175

The admin password defaults to `admin` for local development. Set `PORTFOLIO_ADMIN_PASSWORD` before starting `npm run dev` to use another password. The API binds to localhost; this demo setup is not intended to be exposed directly to the internet.

## Content management

The admin dashboard can edit the profile and portrait, phone and email, social profile links, a separate About page/architecture description, projects and project subprojects, skills, experience, blog posts, CV summary and visitor inquiries. Published content is immediately available on the public site. Project covers can be uploaded as images up to 2 MB; content is stored in `.data/portfolio.json` and persists between restarts.

Visitors can preview published project case studies and their subprojects, visit the About page with a CV summary and portrait, follow profile links and send contact inquiries. The public site has no admin dashboard route or link.

The CV builder offers Classic, Professional and Sidebar layouts. Use the browser's print dialog to save the CV as PDF.

## Verify

```sh
npm run build
npm run lint
```
