# SPROINGO

Springy multiplayer tag for phones and PC. One Node.js server, no database, no build step.

## Run it on your PC

1. Install Node.js 20 or newer from https://nodejs.org
2. Press the Windows key, type `cmd`, press Enter, then run:

```
cd /d "%USERPROFILE%\Downloads"
tar -xf sproingo.zip
cd sproingo
npm install
npm start
```

3. Open http://localhost:3000. Open a second tab to test multiplayer. Press Ctrl+C to stop.

To try a phone on the same Wi-Fi, run `ipconfig`, find your IPv4 address, and open `http://THAT-ADDRESS:3000` on the phone.

## Put it on Render

1. On GitHub, make a new empty repository named `sproingo`.
2. Open a new Command Prompt and run this, with your own GitHub name in the link:

```
cd /d "%USERPROFILE%\Downloads\sproingo"
git init
git add .
git commit -m "First version of SPROINGO"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/sproingo.git
git push -u origin main
```

3. On Render, choose New, then Blueprint, and pick the repository. `render.yaml` fills in the settings.
   To do it by hand, choose Web Service with build command `npm install` and start command `npm start`.
4. Share the onrender.com link Render gives you.

Keep it at one instance, because rooms live in that server's memory.

## Controls

| | PC | Phone |
|---|---|---|
| Move | WASD or arrows | Left thumb |
| Look | Mouse | Drag the right side |
| Jump | Space | JUMP |
| Grab and climb | Hold left click or Shift, push into the wall | Hold GRAB, push into the wall |
| Kick off a wall | Space while climbing | JUMP while climbing |
| Change view | V | View |

Jump again right as you land to build up speed. Red mushrooms launch you.

## Your secret mod menu

Pick a password with 8 or more characters. Never put it in the code or on GitHub.

* On Render: open the service, choose Environment, add `ADMIN_KEY` with your password, and save.
* On your PC: run `set "ADMIN_KEY=your-password"` before `npm start`.

In a game, press the ` key (left of 1), or tap the round clock 5 times on a phone, then type the password.

## Sandbox

Pick Sandbox on the menu, then play with everyone or make a private room.

| | PC | Phone |
|---|---|---|
| Fire | Left click or F | FIRE |
| Climb | Right click or Shift | GRAB |
| Pick a blaster | 1 to 4, or mouse wheel | Colored buttons |
| Spawn | Z Turnling, X Grumproot, C Fizzgourd, T Big Beet, B Boomberries, E menu | Spawn |

Your blasts launch friends but never hurt them. Change the numbers in `public/arsenal.js`.

## Tag modes (they take turns)

* **Hot Glow:** one player glows. Tag someone to pass it on.
* **Glow Spread:** everyone tagged joins the glowing team.

You earn 1 point for every second you are not glowing, and 10 for each tag.

## Boss

Grumblewheek can't be hurt, only fed. Pick up carrots (1) and hay (2), get close, and press G or the yellow button. Change how hard he is at the top of `boss.js`.

## Names

Players type their own name, up to 14 characters. `names.js` blocks rude names and long numbers. No filter catches everything, so the mod menu also has Reset name.

## Easy things to change

* `public/world.js`: `TUNE` has speed, jump and gravity. `buildMap` has the map.
* `server.js`: round length, number of bots and room size are at the top.
* `public/models.glb`: every 3D model, made in Blender. The scripts in `blender` build it.

## Changing the models

Edit the shapes and colors in `blender/characters.py` or `blender/props.py`, then with Blender 5 installed run `blender --background --python blender/build_models.py`. That makes a new `public/models.glb`. `blender/shrink.mjs` makes it smaller for phones, and the game expects it to be run.
