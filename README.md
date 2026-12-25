# World Ludo

A geography quiz board game for kids. Travel 109 stops around the world, from Dhaka to Mecca. Pick an easy, medium or hard question: a right answer moves you a surprise number of stops (1 to 4, 3 to 7 or 6 to 10). You have 5 seconds to answer, or 10 or 20 if you choose. Almost every stop gives a reward or a setback.

Inspired by a printed Bangla world-travel ludo board. The map and artwork here are newly made.

## Play

- **One device:** 2 to 4 players take turns, and any of them can be the computer.
- **Many devices:** one player taps *Create a game* and shares the code. The others enter it and join. No accounts needed.

The host must keep the game open. If the host switches apps or reloads, everyone waits and then carries on. If a player leaves, the computer plays for them until they return.

Moves travel through free public MQTT relays, so players can be on different networks. Messages are scrambled with a key made from the game code and contain animal names only, never personal details. The relays are shared test services without any promise of uptime, so the game uses several at once. Share codes only with people you know.

## Visitor count

Visits and started games are counted with [GoatCounter](https://www.goatcounter.com). The game sends only a page or event name: no player names, game codes or cookies. If you copy this project, change or remove `count.js`.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page and styles |
| `game.js` | Map drawing, rules and screens |
| `online.js` | Linking devices |
| `count.js` | Anonymous visitor count |
| `stops.js` | The 109 stops, their stories, rewards and setbacks |
| `questions.js` | Quiz questions |
| `map.js`, `art.js` | Country shapes, pictures and flags |

There is no build step. To run it locally, serve the folder with any web server, for example `python3 -m http.server`.

## Credits

- Pictures: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft (MIT), plus drawings made for this game
- Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT)
- Country shapes: [Natural Earth](https://www.naturalearthdata.com/) (public domain)
- Device linking: [MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT), with public relays by Eclipse, shiftr.io, Mosquitto, EMQX and HiveMQ
