# MatchFeed

MatchFeed is a mobile-friendly tournament scoreboard for eFootball (PES). A host creates a tournament and shares its invite link. Players open the link, enter their player and team names, and follow the competition from their phones.

## GitHub Pages

The repository root is the website. In **Settings → Pages**, select **Deploy from a branch**, then **main** and **/(root)**. The project URL is https://beanofy.github.io/MatchFeed/. Once connected, friends can open invite links from different networks while the host computer is off.

The hosted version reads its public Supabase project URL and publishable key from `pages-config.js`. Its database functions are defined in `supabase/migrations/001_matchfeed.sql`. Apply the migration to the dedicated database before configuring the frontend. Host keys stay in the creating browser. Share the tournament invite URL with players.

## Run locally

Use Node.js 24 or newer. The app uses built-in Node modules and SQLite, so there are no packages to install.

On Windows, download and extract the repository, then double-click **Start-MatchFeed.cmd**. On macOS, Linux, or Windows, you can also run these commands from the project folder.

```sh
node build.mjs
node local.mjs
```

Open the network address printed by the server. Friends on the same Wi-Fi can use invite links from that address while the host computer stays online. Public internet invites require a reachable server with persistent storage. GitHub Pages alone cannot run the tournament API.

## Host a tournament

1. Select **Create tournament**, give it a name, and choose World Cup, Champions League, Classic Champions League, League, Knockout, or Custom. The cup presets adapt to the number of registered teams. Custom lets you choose groups, qualifying places, and return fixtures.
2. Select **Share invite link** and send it to players. Each player selects **Register team** and enters their details.
3. Select **Start tournament** when everyone has joined. This closes registration and generates the fixtures.
4. Open **Fixtures** to record scores or **Results** to correct them. MatchFeed recalculates standings and advances qualifiers. Players can share a match result as a portrait scorecard.

Host controls are saved in the browser profile that created the tournament. Use the same browser and site address when returning to edit scores. The server stores tournament records in `matchfeed.sqlite` in the launch directory. Keep that file when restarting the server.

## Verify the app

```sh
node build.mjs
node verify.mjs
```

The checks cover registration, host permissions, shared results, score corrections, and progression through all six tournament formats.

## Play on iPhone or Android

Start the server and open its Wi-Fi address in Safari on iPhone or Chrome on Android. The host can create a tournament from their phone and tap **Share invite link**. Players open it on their own phones to register. Keep the server running during play.

For a home-screen shortcut, open the hub in Safari and use **Share → Add to Home Screen**, or use Chrome’s menu on Android and select **Add to Home screen** (or **Install app**, if offered). Open MatchFeed from the shortcut before creating a tournament if you plan to host from it. Host controls are tied to the storage of the browser or shortcut used to create the tournament.

Tournament updates require a connection to the server. On a plain HTTP Wi-Fi address, the app offers a copyable invite link when the system share sheet is unavailable.
