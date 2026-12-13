# Weathercaster

Recommends what to wear from your own wardrobe and the day's weather.
A React and TypeScript rebuild of an older Laravel project.

## Run it

Needs Node 22.12 or newer.

    npm install
    cp .env.example .env.local   # then fill in your Supabase URL and publishable key
    npm run dev

`npm test` runs the tests; `npm run build` type-checks and builds.

## Progress

- [x] Place search and forecast
- [x] Accounts and wardrobe, stored in Supabase
- [x] Outfit picker (the scoring is in `src/outfit/pickOutfits.ts`)
- [x] Ratings, wear history and personal warmth (see `src/outfit/learning.ts`)
- [ ] Installable, offline, deployed

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0). Its free API is for
non-commercial use only.

## Supabase

Run the files in `supabase/migrations`, in order, in the SQL editor of a new project. The app runs on port 3000 because
that's where Supabase sends sign-up links by default; when you deploy, change the site URL under
Authentication > URL configuration. Supabase's built-in email is only for testing: it's heavily
limited and only reaches your own team's addresses, so add an email provider before inviting others.
