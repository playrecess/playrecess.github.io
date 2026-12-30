// THE GAME LIST. To add a game: put it in games/<folder>/ and add one entry here.
// The first game in the list gets the big spot on the home page.
const SITE_NAME = "Recess";

const GAMES = [
  {
    id: "stack",                 // folder name inside games/
    thumb: "svg",                // picture type: svg, jpg or png
    title: "Skyline Stack",
    type: "Arcade",              // the filter buttons are made from these
    about: "Drop each floor on the one below. Miss the edge and your tower gets thinner.",
    controls: "Click, tap or press Space to drop",
    by: "Recess"
  },
  {
    id: "brick-bash",
    thumb: "svg",
    title: "Brick Bash",
    type: "Arcade",
    about: "Clear every brick. Catch the falling yellow balls to get an extra one in play.",
    controls: "Move with the mouse, a finger or the arrow keys. Click or press Space to launch",
    by: "Recess"
  },
  {
    id: "double-up",
    thumb: "svg",
    title: "Double Up",
    type: "Puzzle",
    about: "Slide the tiles and join matching numbers until you reach 2048.",
    controls: "Arrow keys, WASD or swipe",
    by: "Recess"
  },
  {
    id: "mini-golf",
    thumb: "jpg",
    title: "Five Islands Mini Golf",
    type: "Sports",
    about: "Putt through five island holes with a windmill, a banked bowl and a jump over the water.",
    controls: "Drag back from the ball and let go to putt. Drag anywhere else to look around",
    by: "Recess"
  },
  {
    id: "pool",
    thumb: "jpg",
    title: "Precision Pool",
    type: "Sports",
    about: "Eight-ball against the computer, a friend on the same device, or just practice.",
    controls: "Drag to aim, then pull the power slider down and let go. Tap the white ball to add spin",
    by: "Recess"
  },
  {
    id: "broadside",
    thumb: "jpg",
    title: "Broadside",
    type: "Strategy",
    about: "Hide your five warships, then find and sink the other fleet. Play the computer or a friend on the same device.",
    controls: "Tap a square and fire. On a keyboard, arrow keys choose a square and Enter fires",
    by: "Recess"
  },
  {
    id: "breaker-hall",
    thumb: "jpg",
    title: "Breaker Hall",
    type: "Arcade",
    about: "Smash through ten walls of glass, brick and concrete with a heavy steel ball.",
    controls: "Move the mouse, drag or use the arrow keys to steer. Click, tap or press Space to launch",
    by: "Recess"
  },
  {
    id: "clear-ground",
    thumb: "jpg",
    title: "Clear Ground",
    type: "Puzzle",
    about: "Minesweeper in a misty field. Pick the no-guessing option if you want every field to be solvable.",
    controls: "Tap to dig, hold or right-click to plant a flag. Arrow keys, Enter and F also work",
    by: "Recess"
  },
  {
    id: "hairline",
    thumb: "jpg",
    title: "Hairline",
    type: "Puzzle",
    about: "You are a crack in painted glass. Give every bird its own piece without breaking one.",
    controls: "Drag anywhere to aim, let go to grow",
    by: "Recess"
  },
  {
    id: "one-percent",
    thumb: "jpg",
    title: "One Percent",
    type: "Puzzle",
    about: "Set off chain reactions to earn back power before your battery runs out.",
    controls: "Tap a light. Arrow keys and Enter also work",
    by: "Recess"
  },
  {
    id: "deep-cut",
    thumb: "jpg",
    title: "Deep Cut",
    type: "Strategy",
    about: "Run an open-pit mine. Plan blasts, haul ore, upgrade your machines and sell at the right price.",
    controls: "Drag to look around, pinch or scroll to zoom, tap a marked block to plan a blast",
    by: "Recess"
  },
  {
    id: "night-shift",
    thumb: "jpg",
    title: "Night Shift",
    type: "Horror",
    about: "Watch the security cameras in an empty office and report anything that changes.",
    controls: "Tap or click anything that looks wrong. Pinch to zoom in",
    by: "Recess"
  },
];
