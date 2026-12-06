# Hollowreach — the deeper story

Revision25 develops the existing story rather than replacing its maps, cast or gameplay. Spoilers below.

## The story in plain language

**The kingdom turned a warning into an order.** The bell once warned people about failing roofs. The court made it dictate their lives. Glass carried the command; silk bound workers to it. Something built to protect people became a way to own them.

**You are freeing people, not collecting a throne.** The Witness opens your cage, but warns that breaking one lock is not the same as bringing its prisoners home. That distinction carries the campaign: your strength opens the route; other people's skills make a life beyond it possible.

**Sera is the Pilgrim's missing daughter.** The Pilgrim mistakes her last letter—“I have left a space for you”—for a farewell. Sera has actually kept a place for a homecoming in her weaving. Her service crossing is practical care, not a royal monument. Seeing both of them on the final road now resolves a relationship established earlier.

**Veyra is your future self, not a stranger wearing your moves.** She remembers opening the gates and seeing the kingdom collapse. She returns convinced that freedom caused the disaster. Her mistake is treating one remembered future as the only future, and calling imprisonment protection. Her familiar fighting kit now reinforces that identity rather than merely making her a harder copy.

**The final victory rejects her answer, not the need for responsibility.** Defeating Veyra does not repair every roof or undo every loss. You leave the crown behind and join the people beyond the door. They can choose, cooperate and rebuild without being commanded. The survivors are the ending's answer to Veyra—not a decorative reward after her fight.

## Each character has a different stake

- **The Witness:** starts the escape; insists it must become more than an individual victory.
- **The Pilgrim / Sera:** separation, a misunderstood letter and an eventual homecoming.
- **The Bellkeeper:** admits enabling the oppression. The ending promises accountable action, not instant absolution.
- **Iri:** protects names the court erased. Her sister is not among the final survivors; the story does not invent a miraculous reunion or falsely certify her fate.
- **Orr:** saves one family before speaking of saving a kingdom.
- **Nemi:** recognises Veyra through familiar footsteps, foreshadowing identity without an early exposition dump.
- **The apprentice:** shows that a craft used for control can be used for repair.

The guardians defend different failed ideas: the Seamer confuses maintaining a gate with keeping it shut; the Widow fears the weight of what her threads hold; the Glasswright cannot trust silence; Veilmother calls forced unity survival. Veyra carries that reasoning to its conclusion.

## Dialogue examples

**Pilgrim:** “The last one said: I have left a space for you. I thought she meant a grave.”

**Sera after the spindle opens:** “A way out that does not ask for a crown. I can leave the loom without leaving everyone behind.”

**Veyra:** “I remember being you, certain that an open door was the end of the story. I came back to stop us.”

**Final Bellkeeper:** “A warning should tell people what is wrong, not what they must become.”

## What is implemented

Nine revised NPC conversations, eight revised existing tablets/discoveries, six guardian introductions, five conditional postprogress responses, Veyra's defeat passage and four distinct survivor epilogues. All eight tablet/discovery texts are attached to already-readable interactions.

E advances dialogue/confirms; J only cycles choices; Q closes. Compact pages preserve the full text. Native-HUD-only Coins, Veyra's160HP/40-damage buff, existing rewards, terrain, routes and meshes are unchanged.

Local lore checks, eleven inherited suites, all six24 repair regressions and the4MiB rehearsal pass. The old room-text equality assertion is replaced by a stricter comparison that permits speech/inscription changes only. Native presentation and balance are not certified.

## Updated complete code

`HOLLOWREACH_CAMPAIGN_25_WORLD_CODE.js.xz` contains the full standalone world code, compressed losslessly for workspace headroom. Extract it with7-Zip/XZ, then install the resulting `.js` as a complete replacement—not a patch appended to24. Expanded size489,508 bytes, below512,000.

Before replacing active code: in OLD code save the exact origin and use Leave play / restore options. Recover retained terrain read-only at that exact origin; never guess or Build over it. Story remains session-only; native Coins retain their keys. Existing24 installation precautions still apply.

Build/reproducers: `revision25/`. QA: `HOLLOWREACH_CAMPAIGN_25_QA.json`. Previous source files and accepted assets remain intact. Four superseded generated UI artifacts were retained losslessly in `HISTORICAL_UI_ARTIFACTS_25.tar.xz`; restoration hashes are in `maintenance/ARCHIVE25.json`.
