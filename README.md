# Next Stop

An animated blog by Sourabh Somani. Every post is a station, every topic is a line, and scrolling moves the train.

Built with Astro, MDX, Three.js and GSAP. The finished site is plain static files.

## Try it on your computer

You need Node.js 22.12 or newer.

```
npm install
npm run dev
```

Open the address it prints, usually http://localhost:4321.

## Publish on GitHub Pages with your own subdomain

These steps use `blog.sourabhsomani.com`. If you want another name, change it in `astro.config.mjs` first.

1. Create a new repository on GitHub, for example `next-stop`.
2. Put these files in it. Make sure the hidden `.github` folder is included, because it does the publishing.

   ```
   git init -b main
   git add .
   git commit -m "Next Stop"
   git remote add origin https://github.com/sourabhsomani/next-stop.git
   git push -u origin main
   ```

3. In the repository, open **Settings > Pages**. Under **Source**, choose **GitHub Actions**.
4. Where you manage the domain `sourabhsomani.com`, add a DNS record: type `CNAME`, name `blog`, value `sourabhsomani.github.io`.
5. Back in **Settings > Pages**, type `blog.sourabhsomani.com` under **Custom domain** and save. When the check passes, turn on **Enforce HTTPS**. The DNS change can take a few minutes, sometimes up to a day.
6. Open the **Actions** tab and run **Publish the blog** once with **Run workflow**, or push any change.

After that it publishes on every push to `main`, and every morning around 5:53 India time.

### Without your own domain

Under **Settings > Secrets and variables > Actions > Variables**, add:

- `SITE_URL` with the value `https://sourabhsomani.github.io`
- `BASE_PATH` with the value `/next-stop`

### Good to know

- GitHub can start scheduled runs late when it is busy.
- In a public repository, GitHub pauses scheduled runs after 60 days with no activity. A push or the **Enable workflow** button starts them again.

## Where to change things

| What | Where |
| --- | --- |
| Name, bio links, email service | `src/lib/site.ts` |
| Topics, their colours and letters | `src/lib/lines.ts` |
| Which tag gives which giant object | `src/lib/objects.ts` |
| The shapes of the giant objects | `src/world/objects.js` |
| Track, camera, time of day | `src/world/world.js` |
| Colours and fonts | `src/styles/global.css` |

### Open the ticket counter (email)

Paste your email service's address into `subscribeEndpoint` in `src/lib/site.ts`. The service must accept a POST with a field called `email`, allow requests from your domain (CORS), and answer with status 200 when the address is saved. The page says "Subscribed" only after that answer. While the setting is empty, visitors see the RSS link.

### Add a new giant object

1. Draw it in `src/world/objects.js`, next to the others.
2. Add its name and tags in `src/lib/objects.ts`.
3. Draw its still picture, which people without 3D see:

   ```
   npm i -D playwright
   npx playwright install chromium
   node scripts/render-stills.mjs
   ```

## Fonts

Khand, Mukta and JetBrains Mono are used under the SIL Open Font License. The files are in the project, so visitors do not contact a font server.
