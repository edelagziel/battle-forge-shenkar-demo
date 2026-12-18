# Battle Forge incubator demo

Deploy as one Render **Web Service**, using the **Free** plan. Multiplayer needs
the Node server and cannot run on a static site alone. `render.yaml` describes
the dedicated service; do not apply it to unrelated services.

- Runtime: Node 22.22.0; install: `npm ci --omit=dev`; start: `npm start`.
- Set `NODE_ENV=production`. Render sets `PORT` and `RENDER_EXTERNAL_URL`.
- Bind to `0.0.0.0`; health check: `/healthz`.
- The browser uses the current origin and `wss:` on HTTPS for `/play`.
- Invitations use `RENDER_EXTERNAL_URL`; set `PUBLIC_ORIGIN` for another host.
- Static files are explicitly allowlisted. Server source, credentials, tests,
  logs and package metadata are never served.
- Production disables developer menus, cheat actions, test rooms and multiplayer
  inspection. Local development retains the existing tools.
- No database, disks, worker, paid instance or other paid resources are needed.

## Demo behavior

Campaign progress stays in each browser's local storage. Multiplayer rooms are
held in server memory, so a restart or deployment ends live rooms. Keep one
instance; horizontal scaling would require shared room state.

Render Free instances sleep after inactivity and the first visit may take time
to start. They share the workspace's monthly free instance-hour allowance.
Other free services can consume that allowance. Do not upgrade automatically.

## Verification

`node --test tests/cloud.test.js` verifies the production origin policy, private
file protection, test flags and disabled diagnostics using an ephemeral port.

With Playwright available locally, run acceptance against the actual deployment:

```powershell
$env:DEMO_URL = 'https://YOUR-SERVICE.onrender.com'
node tests/deployment.js
```

The script uses isolated desktop and mobile browser contexts, actual touch drag
crafting, campaign combat, 1v1 and 2v2 combat, invitations, reconnects, surrender
results, asset checks and private-file checks. Reports and screenshots are written
under `output/playwright/`. Mobile coverage is browser emulation, not physical
iOS Safari or Android device acceptance.

The inherited `npm test` suite currently has 7 failures out of 15 tests, including
the older Fireball name expectation versus the current Kaboom card and battle
balance/timing expectations. Deployment work leaves `shared.js` and gameplay rules
unchanged. Report these separately from deployment acceptance.
