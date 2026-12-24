# World Ludo

A geography quiz board game for kids. Travel 109 stops around the world, from Dhaka to Mecca. Pick an easy, medium or hard question: a right answer moves you 2, 4 or 6 stops. Almost every stop gives a reward or a setback.

Inspired by a printed Bangla world-travel ludo board. The map and artwork here are newly made.

## Play

- **One device:** 2 to 4 players take turns, and any of them can be the computer.
- **Many devices:** one player taps *Create a game* and shares the code. The others enter it and join. No accounts needed.

The host must keep the game open. If the host reloads the page, they can carry on hosting the same game. If a player leaves, the computer plays for them until they return with the same code.

Share codes only with people you know: linked devices can see each other's internet address. Some school, office and mobile networks block direct links.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page and styles |
| `game.js` | Map drawing, rules and screens |
| `online.js` | Linking devices |
| `stops.js` | The 109 stops, their stories, rewards and setbacks |
| `questions.js` | Quiz questions |
| `map.js`, `art.js` | Country shapes, pictures and flags |

There is no build step. To run it locally, serve the folder with any web server, for example `python3 -m http.server`.

## Credits

- Pictures: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft (MIT), plus drawings made for this game
- Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT)
- Country shapes: [Natural Earth](https://www.naturalearthdata.com/) (public domain)
- Device linking: [PeerJS](https://peerjs.com) (MIT)
