# TheReasonable

A five-table presentation on *The Crucible* through the psychological lens. Each table's Chromebook gets a random character, and the talk walks through Act I, Act II, Act III and Today to show how each character's reasoning changes.

## Pages

| Page | Where | What it does |
| --- | --- | --- |
| Projector | `/projector` | The overhead screen. Open it first; it makes the room code and holds the live state. |
| Table | `/table` | One per Chromebook. Shows that table's character for the part on screen, a table question, a 0 to 10 vote and a raise-hand button. |
| Clicker | `/clicker` | Phone remote: Start, Next, Back, raised hands, script peek, shuffle, restart. |
| Teleprompter | `/teleprompter` | Every slide's script, following the projector. Has text size and mirror buttons. |

## Running it

1. Open `/projector` on the computer connected to the screen. It shows a room code.
2. On each Chromebook open `/table`, type the code and pick the table number (2 in front, 3 in back).
3. Open `/clicker` on a phone and `/teleprompter` on a laptop with the same code.
4. Press **S** on the projector (or Shuffle on the clicker) to reshuffle characters, then Start.

Reloading the projector always goes back to the waiting room. Projector keys: right arrow, Space or Page Down for next; left arrow or Page Up for back; **F** full screen; **H** lowers all hands; Home goes back to the waiting room. Presenter remotes that send Page Up and Page Down work too.

## Editing the content

All words live in [`content.js`](content.js). Each field matches a blank in the two fill-in templates. Anything left as `""` shows as **[Missing Submitted Content]**. Images for the Act setup slides go in the `images/` folder; put the file name in that slide's `image` field.

## How the devices talk

GitHub Pages can't run a server, so devices sync through free public MQTT brokers (HiveMQ, EMQX and shiftr.io) over secure websockets. Every device joins all three and ignores repeats, so one blocked broker doesn't break the room. If a school network blocks all of them, the projector still runs from its keyboard, and each table can pick its character by hand and click through the parts.

Testing tips: `?offline=1` skips the brokers (tabs in one browser still sync), and `?room=ABCD` joins a room straight from a link.
