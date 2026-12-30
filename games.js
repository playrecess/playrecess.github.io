// THE GAME LIST. To add a game: put it in games/<folder>/ and add one entry here.
// The first game in the list gets the big spot on the home page.
const SITE_NAME = "Recess";

const GAMES = [
  {
    id: "stack",                 // folder name inside games/
    title: "Skyline Stack",
    type: "Arcade",              // the filter buttons are made from these
    about: "Drop each floor on the one below. Miss the edge and your tower gets thinner.",
    controls: "Click, tap or press Space to drop",
    by: "Recess"
  },
  {
    id: "brick-bash",
    title: "Brick Bash",
    type: "Arcade",
    about: "Clear every brick. Catch the falling yellow balls to get an extra one in play.",
    controls: "Move with the mouse, a finger or the arrow keys. Click or press Space to launch",
    by: "Recess"
  },
  {
    id: "double-up",
    title: "Double Up",
    type: "Puzzle",
    about: "Slide the tiles and join matching numbers until you reach 2048.",
    controls: "Arrow keys, WASD or swipe",
    by: "Recess"
  },
];
