# Castle Ledger

A local Rise of Castles planner and KOP daily reward dashboard. The planner opens without a key. Guest edits stay in the current tab until you reload or close it. Sign in to save your roster, levels, skill costs and inventory, or select **KOP Reward Claim** to unlock the private dashboard.

## Running the service

The production service uses Node 22.14+, PostgreSQL over a local Unix socket, and a binary encryption key delivered by systemd. Run `sudo systemctl status castle-ledger` to check it and `sudo systemctl restart castle-ledger` to restart the installed release. The web service listens on loopback port 7901. Use the HTTPS tunnel for remote access. Never publish PostgreSQL or the plaintext HTTP listener.

Read [Operations and recovery](OPERATIONS.md) before installing, importing, updating or restoring. The process no longer consumes a local login file or environment API key. Build with `npm ci && npm run build`. The optional Compose example expects an existing socket, matching Linux uid/gid and a protected key supplied outside the build. Run one scheduler only.

## Profiles and privacy

Sign in with your existing key. The **Admin** shield appears only for an enabled administrator. Use **Add user** to generate a key and share it privately. The key is displayed once. The directory shows active names, roles and successful sign-ins. Page views count visits and reloads of the dashboard since migration, including guests. Today uses UTC. No historic visits or unique visitors are inferred.

All players share the public game reference data. Each signed-in profile has separate encrypted accounts, history and planner records. No password or stored key can be retrieved from the site. Reloading restores the active tab and saved planner while your session is valid. Select your name and confirm **Log out** to end the session. Inactivity signs you out after 15 minutes. Guest plans are temporary.

## Planner reference

The bundled snapshot is dated 23 December 2026. It covers 134 legendary combat heroes through X30 and 1,063 ranked lineups. The 25 additional development and early combat entries are a partial list for ownership and EXP planning. The calculator avoids applying legendary skill costs to these entries.

- **Hero details** uses the [ROCMeta directory](https://rocmeta.com/heroes) and the [cavalry](https://rocmeta.com/cavalry-combos), [archer](https://rocmeta.com/archer-combos) and [footmen](https://rocmeta.com/footmen-combos) rankings. Portraits load directly from ROCMeta without a referrer, with an initials fallback. Use the plus button to mark ownership, or open a hero for positioning, EXP and skill costs.
- **Legion picks** opens with Normal legendary combat heroes. Multiple season, class and troop filters combine alternatives within each group. Season selections restrict suggested teams unless you choose **Use all**. **My team** uses as many owned heroes as possible and weighs their level, trained skills and max status. **Ideal team** ignores progress and ownership. Early choices weigh skill range, control, protection and the interactions of specific pairs. The 31 placement notes and example trios draw on combat skill descriptions and a [second early lineup guide](https://medievalfun.com/rise-of-empires-ice-and-fire-best-hero-combinations/). Other eras prefer recorded teams by tier and rank, with position estimates for incomplete coverage. For large pools, row candidates are shortlisted. Suggestions ignore skins, gear and opponents. Each troop is evaluated separately.
- Signed-in profiles save owned heroes, active filters, lineup choices, selected calculator heroes, EXP order, skill levels, copy rules and inventory. Search terms and trial budgets stay temporary. Signing back in restores the saved profile.
- Supplementary names and roles come from [stationing guidance](https://0u0roe.wordpress.com/2023/01/03/rise-of-empires-stationing-development-heroes/), [EXP support heroes](https://medievalfun.com/rise-of-empires-how-to-level-up-heroes-fast/) and player reports on [epic heroes](https://www.reddit.com/r/RiseofEmpires/comments/nv8cwr/) and [training](https://www.reddit.com/r/RiseofEmpires/comments/knk3a5/).
- **Hero EXP** uses the [level-by-level table](https://www.youtube.com/watch?v=Ggrb5kNPtd0&t=128s). Level 1 to 50 costs 94,172,800 EXP. Progress is EXP already earned within the current level. The level table totals the selected heroes crossing each level. The budget funds targets in order, with any balance moving to the next hero. Prioritize moves a hero to the front.
- **Wisdom medals** uses the [classic unlock requirements](https://gurugamer.com/mobile-games/rise-of-empires-ice-and-fire-heroes-guide-12995/amp), [skill walkthrough](https://www.youtube.com/watch?v=7MHfCNa-8CM&t=51s), [ROCAcademy guide](https://www.riseofcastles.net/en/guiaheroi) and [modern cost chart](https://static.wixstatic.com/media/43ee96_3bba7ebfd919408f89bfaf601b66cf76~mv2.png). Normal gold defaults to 2 copies. The 4-copy option covers legacy heroes requiring another matching copy for skills 7 and 8. Seasonal and special heroes default to 34 copies. Verify against the actual skill screens on your server. These counts include recruitment. The remaining cost panel excludes the original. Modern shared costs for skills 1–4 are derived from full totals less skills 5–8. Enter previously spent materials for a partial top row.
- **Calculator** offers editable item size presets, including [hourly reward items](https://tools.riseofcastles.net/cop-planner/). Add denominations in EXP or minutes to fit your bag. The reachable level uses the entire bag. Universal speed-ups count once overall and can supplement any one dedicated category. Nothing here consumes in-game items or reads your game inventory.

To refresh the combat directory and formation order, install Beautiful Soup 4 in a Python environment and run `python3 scripts/roster.py`. Review the season metadata and run the tests before publishing an update. Additional early entries are maintained in `public/support.js`.

## New planner controls

Hero Details shows fully maxed heroes first within your filters. The **EXP & medals** queue and calculator pickers put the starred hero first and maxed heroes last. EXP follows the selected level target. Medal costs cover the remaining skills through level 10. The calculator excludes 100, 500, 1,000 and 10,000 EXP items from totals and keeps previously saved quantities.

Choose a building tile to see its remaining upgrades. **Set target** limits the journey and adds a summary of known materials and times for that building. Each completed step updates the totals. **Reset** clears the target and returns just that building to its starting level. **Undo** reverses the last completion or reset while the journey is open.

Open a portrait to record hero level, EXP progress and skill levels. The star moves that hero to the front of the EXP queue. Use **Max hero** to set level 50 and maximum skills and **Undo max** to revert before editing further or closing the panel. Non-legendary entries allow a custom skill count. See [the building guide](BUILDINGS.md) for coverage and source notes.

## Verification

```sh
npm run typecheck
npm test
npm run build
```

The database integration test requires an empty disposable test database and simulated claims. See [Operations and recovery](OPERATIONS.md).
