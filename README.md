# Recess

A site of free browser games. Open `index.html` to run it on your own computer.

**Want to help? Read [Joining the team](JOIN.md) first.** It lists what becomes public and how to get set up.

## Post an idea
Go to **Issues**, then **New issue**, then **Game idea**.

## Add a game
1. Copy `games/starter` and rename the copy, for example `games/space-race`. Use lowercase letters and dashes.
2. Build the game in that folder. It must start from `index.html`.
3. Add a 4:3 picture named `thumb.svg`, `thumb.jpg` or `thumb.png` to the folder.
4. Paste an entry like this into `games.js`, just above the last `];`. Keep the comma after `}`: without it the whole site stops loading.

   ```js
   {
     id: "space-race",
     title: "Space Race",
     type: "Arcade",
     about: "What you do in the game.",
     controls: "Arrow keys",
     by: "Your nickname"
   },
   ```

   Optional: add `thumb: "jpg"` (or `"svg"`, `"png"`) to say which picture type you used. The site then loads it without guessing.

5. Open the home page and check that every game still shows.
6. Commit and push. The live site updates by itself after a minute or two.

Only add games you made, or games whose licence allows sharing. Credit the maker in `by`.

The site name is at the top of `games.js`.

Keep real names, emails and other personal details out of ideas, code and `by` credits. Everything here is public.
