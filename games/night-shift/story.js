// SPOILERS. Everything written in the game lives here.
(function () {
const NS = window.NS;
NS.FULL = 7; NS.BUILT = 2;
NS.DATES = ['', 'SUN 08 NOV 1998', 'MON 09 NOV 1998', 'TUE 10 NOV 1998', 'WED 11 NOV 1998', 'THU 12 NOV 1998', 'FRI 13 NOV 1998', 'SAT 14 NOV 1998'];
NS.DOCS = {
  handover: { kind: 'letter', title: 'Handover', body: `Welcome to Ostrander Mutual, fourth floor.

You will be in the booth with the cameras from midnight until six. The floor has been closed to staff for some years. We keep it as it was, and we keep it watched. You will not need to walk it. Please don't.

It is a quiet post. Most of the work is looking at rooms where nothing is happening and being sure of it.

The guard before you left in good order. If you find anything of his in the desk, it can go in the bin.

M. Loach
Building Services` },
  rules: { kind: 'card', title: 'Booth rules', body: `1. Learn the rooms before midnight. The way they look then is the way they look.

2. If something changes, report it. Tap it, say what kind of change it is, and file. The room will be put back.

3. Don't guess. A wrong report ties up the line and costs you my confidence.

4. Don't let changes pile up. You will hear the hum in the booth stop. That means you have let too many go. Report one, quickly.

5. A phone may ring on the floor. It is a fault on the line. Leave it.

6. Nobody works on the fourth floor at night. If you see a person, report them.

7. If you are unsure, trust the reference photographs. They were taken on a good clean morning.` },
  tape1: { kind: 'tape', title: 'Tape 1, desk drawer', body: `Testing. This is Imre Sandoval, fourth floor booth. Quarter past six in the morning.

Nineteen reports tonight. Loach says nineteen is a good night.

I asked her what the floor used to be for. She said records. I said what kind of records. She said, the kind you keep.

The phone went again. Same time as always. I never wrote the time down, because I was told it's a fault.

But a fault doesn't keep time.

So I've started a list of my own. Not of what changes. She's got that. Mine's about how.` },
  memo2: { kind: 'letter', title: 'Note under the door', body: `A good first night. I have had guards who did worse.

Two reminders, since they come up.

The clock in reception is set by the building. If it disagrees with your screen, that is a change like any other.

And rule six. From time to time you will see somebody at a desk. It can look very ordinary. Report them promptly. It is kinder than leaving them there.

M. Loach` },
  tape2: { kind: 'tape', title: 'Tape 2, desk drawer', body: `Sandoval. It's, I don't know. Late.

There was a woman at the back desks tonight. Working. She had her shoes off under the chair.

I had the form filled in and I just sat there holding it. Then I thought, rule six, and I sent it.

And she was gone, and the chair was pushed in. Square to the desk. Pens in a line.

Two years I've been looking at things out of place and I thought that was the thing to be scared of.

I went back through my list after. Half of it is somebody in a hurry. Doors. Chairs. A light left on.

The other half is somebody tidying up.` },
  slip: { kind: 'slip', title: 'Page from a desk calendar', body: `THURSDAY
14 NOVEMBER 1991

Thank you for not saying anything. We're nearly finished up here.

There's cake in the break room after three, if they let you leave the desk.` },
};
NS.CALL = { 1: ['The line is open. It sounds like a room with several people in it.', 'Someone laughs, a long way from the phone.', '"Hello, is that the desk downstairs? It\'s the fourth floor."', '"Could you send someone up, the door\'s gone and"', 'The line closes.'],
  2: ['The line is open. The room is quieter than last night.', '"Hello, desk? Fourth floor again."', '"It\'s all right, we\'re all right. It\'s only that nobody came."', '"Can you tell me what time you\'ve got down there?"', 'You look at the screen. 3:12.', 'The line closes.'] };
NS.LOSE = { in: { title: 'It got in', body: 'The hum stops and does not come back. One by one the cameras find the same room.' }, trust: { title: 'You were relieved', body: 'Loach took you off the desk before the end of the shift. For the rest of the night, nobody was watching the floor.' } };
})();
