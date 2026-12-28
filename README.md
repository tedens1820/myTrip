# myTrip

A phone-first trip recorder. Open it at https://tedens1820.github.io/myTrip/ and add it to your home screen.

- **Start a trip**: saves your starting point and opens Google Maps, Waze or Apple Maps.
- **Pause here**: saves where you stopped; log fuel, food, drinks and other spending.
- **Stop**: shows your places on one map, miles driven, fuel economy and spending by category.
- **Trip Replay**: turns a finished trip into a short video of the route, stops and cost, made on the phone (`replay.js`).
- **Real Cost**: shares a finished trip by link, with what it cost. Friends can copy it as their own plan (`realcost.js`). Needs the `shares` block in `firestore.rules`.
- **Import Timeline**: fill in the exact route from a Google Maps Timeline export.

All trip data stays in your phone's browser. Use Settings › Download backup to keep a copy.
