# Storm on a saucer

A 3D brick world you can play in the browser. You fly a copper steam kettle over a valley of toy bricks on a giant saucer and pour the weather on it: rain for the pumpkins, snow for the lake, a spark for the teacup ride. The people who live there have wishes. Help them and the town grows.

**Play it here:** https://vaibhav-kumar-dev.github.io/storm-on-a-saucer/

![Storm on a saucer: a brick tower, a red chili dragon and a small train on a blue and white saucer above the clouds](social.jpg)

Nothing to install and no sign-up. Play with keyboard and mouse or by touch. It needs WebGL, which current browsers have.

## How to play

1. Follow the orange arrow to the person who needs you.
2. Pick the right cup and hold the orange button to pour.
3. Every wish pays in bricks. Use them to build.

| | Keyboard and mouse | Phone |
| --- | --- | --- |
| Fly | `W` `A` `S` `D` or the arrow keys, `Shift` is faster, `R` and `F` go up and down | the round stick, or tap a place to fly there |
| Pour | `1` to `7` pick a cup, hold `Space` | tap a cup, hold the orange button |
| Mix two cups | `X` | tap **Mix** |
| Walk | `E` hops out of the kettle, `Space` jumps | tap **Hop out** |
| Build | `N`, and `Q` turns the plan | tap **Build** |
| Look around | drag, scroll to zoom | drag, pinch to zoom |

`B` opens the weather book, `V` shows how the valley is doing, `P` is photo mode, `M` is sound. The `?` button lists everything else. Your valley is saved in your browser, so it is still there when you come back.

![Flying over the lake. Olive wants a spark on the big whisk, so the teacup ride can start](docs/valley.jpg)

## What the weather does

| Cup | In the valley |
| --- | --- |
| Rain | makes the fields grow, fills the lake until it spills, makes the cloud sheep heavy |
| Sun | ripens the food, melts the snow, dries the lake |
| Wind | turns the pepper mills, and the mills power the lamps |
| Snow | freezes the lake for skating and brings a snowman |
| Spark | starts the teacup ride, lights pumpkin lanterns, sends toast flying out of the bakery |
| Bricks | drops bricks you can stack |
| Colour | paints the ground and the cloud sheep, and cheers up everybody it hits |

Any two of the first five can be mixed. That makes ten more: sun shower, big storm, hail, thunderstorm, warm breeze, ice art, fireworks, blizzard, twister and northern lights.

The weather book keeps a list of 79 things to find.

![Rain on Haldi's pumpkin field, and Haldi under her umbrella](docs/rain.jpg)

## Meet the people

Hop out and walk up to somebody. They eat every morning, go to work, skate when the lake is frozen and sleep at night. New people move in when there is joy, food and a free bed.

![Talking to Haldi between ripe pumpkins](docs/talk.jpg)

## Three lands

The valley is only the first one. Help a few people and two rings open over the rim.

**The spice pan** is a hot iron pan full of spice dunes, with an oasis to fill, a spice box under the sand, camels to ride and a storm to calm down.

![The spice pan: tents, palms and an open spice box between yellow dunes](docs/pan.jpg)

**The blue bowl** is a sea. Rain lifts the water, wind pushes the boats and snow makes ice you can walk on. You can sail, swim, dive for pearls and ride the whale.

![The blue bowl: a small harbour, a lighthouse and walnut boats](docs/bowl.jpg)

## Clouds of your own

Six clouds in the sky are yours. Take one of eleven ready plans, like a castle, a ship or a sleepy cat, and watch the bricks fly in. Or lay every brick by hand.

![A castle of 938 bricks on a cloud](docs/cloud.jpg)

## Also in the valley

- **Mirchi, the chili dragon,** lives on the mountain. Cool him down with rain or snow and he lets you ride him.
- **A brick railway** round the rim. Ride along in a wagon or drive the pressure-cooker engine yourself.
- **Seven races** through rings, by kettle, dragon, camel, boat and whale. There are three medals for each, and next time the ghost of your best run flies with you.
- **Eight festivals** on their real days: New Year, Kite day, Holi, Eid, Moon festival, Pumpkin night, Diwali and Winter lights. The book can put any of them up whenever you like.
- **Twelve golden spoons,** hidden for people who walk.

![Riding the chili dragon past the tower](docs/dragon.jpg)

![A festival night with strings of lights round the tower](docs/festival.jpg)

![Flying through a ring in the race round the saucer](docs/race.jpg)

## On a phone

<img src="docs/phone.jpg" width="300" alt="The game on a phone, with a round stick on the left and the pour button on the right">

The page has a web app manifest and icons, so a phone's browser can add it to the home screen. Open the link and choose **Add to Home screen**.

## How it is built

- Plain HTML, CSS and JavaScript with [three.js](https://threejs.org/) r155. No framework and no build step. three.js and the two fonts come from public hosts.
- No model, picture or sound files. Every brick, person, tree and sound is made by code when the page opens.
- All bricks share one plastic shader and are drawn as instances. A picture of the valley is about 700,000 to 850,000 triangles in roughly 200 draw calls.
- The sea is a grid of round studs. Each one has a height and a speed and pulls its neighbours, so waves run, break on the shore and freeze.
- The game measures how fast it draws and picks the picture quality that fits the computer. You can also choose it yourself in the settings.
- The same files also run as an artifact inside Claude. There, people answer whatever you write to them, and the builder on the clouds plans what you describe. In the GitHub version they use their own lines and the ready plans.

## Files

| File | What is in it |
| --- | --- |
| `index.html` | the page, its styles, and the loader |
| `js/kit.js` | maths helpers, the brick pieces and the plastic shader |
| `js/land.js` | the valley: ground, water, village, tower, farm, woods |
| `js/sky.js`, `js/post.js` | light, day and night, clouds, glow and colour |
| `js/weather.js`, `js/mixes.js` | what every cup and every mix does |
| `js/folk.js`, `js/walk.js`, `js/chat.js` | the people, walking and talking |
| `js/village.js`, `js/jobs.js` | food, power and joy, buildings, seasons, everyday jobs |
| `js/dragon.js`, `js/rail.js`, `js/race.js`, `js/fest.js` | the dragon, the railway, races and festivals |
| `js/lands.js`, `js/pan.js`, `js/sea.js`, `js/bowl.js` | travelling, the spice pan and the blue bowl |
| `js/cloud.js`, `js/bricks.js`, `js/plans.js`, `js/mind.js` | building on your own clouds |
| `js/play.js`, `js/hud.js` | the rules, the kettle, the camera, saving, everything on the glass |
| `js/sound.js` | every sound |
| `js/account.js` | keeps a copy of the save when the game runs inside Claude |
| `manifest.webmanifest`, `icons/`, `social.jpg` | the web app manifest, its icons and the picture shown when the link is shared |
| `docs/` | the pictures on this page |

## Credits

- [three.js](https://threejs.org/), MIT License
- [Shrikhand](https://fonts.google.com/specimen/Shrikhand) by Jonny Pinhorn and [Nunito](https://fonts.google.com/specimen/Nunito) by Vernon Adams, Cyreal and Jacques Le Bailly, both under the SIL Open Font License 1.1

The characters, the places and all models are original.

## License

© 2026 Vaibhav Kumar. All rights reserved.

You may play the game and read the code here. Copying, changing, publishing or selling any part of it needs written permission. See [LICENSE](LICENSE).
