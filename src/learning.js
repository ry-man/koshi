(function () {
'use strict';

const engine = typeof module !== 'undefined' && module.exports ? require('./game.js') : globalThis.KoshiGame;
const { Game, COOLDOWNS, SLIMES, FOODS, ITEMS, OBJECTS, WEAPONS, HAZARDS, PORTALS, LEVELS, SPEED, COW_SPEED, brickRegions, levelObjective } = engine;

const GUIDE = [
  {
    title: 'Movement & controls',
    practice: 'aim',
    sections: [
      ['Aim at bricks, not objects', 'Click or tap a boundary brick. Koshi travels toward that exact spot, collecting anything along his path. He stops at the first solid brick he touches. Pick another brick to leave it.'],
      ['Change course', 'Select a different available brick while Koshi is moving to redirect him immediately. A blocked or invalid selection does not use a cooldown or a Crumbler selection.'],
      ['Keyboard & pause', 'Tab to a brick and press Enter or Space to aim at its center. Open the exit button to pause, then choose Cancel to resume, or use Escape or Space outside a control to pause/resume. Pause freezes cooldowns, slime holds, weapons, and previews. In the installed app, intercepted Back gestures are ignored rather than pausing. Switching away pauses automatically; resume explicitly.'],
      ['A fresh attempt', 'Choose Restart Level in the pause menu to reset the current level. End Level returns to the level map.'],
    ],
  },
  {
    title: 'Power-ups & risky items',
    practice: 'cookie',
    sections: [
      [ITEMS['smiley-cookie'].name, 'Koshi opens wide and vacuums food on screen and just beyond its edges toward his moving mouth. He keeps moving normally, scores each snack, then licks his lips.', 'item:smiley-cookie'],
      ['Cat Shields', 'Absorb hits before Koshi loses a heart: red absorbs 1, green 2, and blue 3. Each hit weakens the shield and changes it to the next color; another Cat Shield replaces the current one, even if it is weaker.', ['red', 'green', 'blue'].map(color => `item:cat-shield-${color}`)],
      [ITEMS.key.name, 'Collect keys from pickups or defeated key-carrying enemies. The Keys counter shows your stock. Touch a treasure chest with enough keys to spend the required number and open it.', 'item:key'],
      [ITEMS['treasure-chest'].name, 'A chest is a locked Cat Block source, not a regular pickup. Collect the required keys first, then touch the chest to open it. A chest without enough keys stays in place.', 'item:treasure-chest'],
      [ITEMS['cat-block'].name, 'Collect the Cat Block from its pickup, a marked carrier, or an unlocked chest. In campaign play it is kept on a win; leaving or losing forfeits an unbanked block. Each level can award it only once per profile.', 'item:cat-block'],
      ['Item Case', 'A square glass case holds an item or weapon. Koshi and enemies pass through it without collision. A sword, hammer or axe automatically strikes the glass in range, using one strike; a fired Rope Dart can also shatter it. The glass breaks into fading chunks and the released pickup can then be collected. Walking through unarmed or using Boost does not break it. Choose Item Case in the Tutorial to practice.', 'object:item-case'],
      ['Boom Time', 'A bomb-shaped clock adds activations to an equipped Boom Helmet: red adds 1, green 3, and blue 8. It does not add time to the level clock. Without a helmet it is collected with no effect.', Object.entries(ITEMS).filter(([, item]) => item.counts).map(([type]) => `item:${type}`)],
      ['Stopwatches', 'Add time to the level clock: red adds 10 seconds, green 30, and blue 60. The bonus is printed on the face. Stopwatch bonuses add together.', Object.entries(ITEMS).filter(([, item]) => item.seconds).map(([type]) => `item:${type}`)],
      [ITEMS.battery.name, 'Adds one charge to the battery stockpile. The swirling lightning bolt shows how many you hold. Touch a used spawning brick to make it produce its item again; each new touch spends one battery.', 'item:battery'],
      [ITEMS.anvil.name, 'A shaded black iron anvil with grey and blue highlights and a thin bright outline fully restores your held weapon: original strikes for swords and hammers, original shots for Rope Darts, or a fresh full timer for axes. It does not stack extra strikes, shots or time, replace the weapon, or affect the level clock. Collected with no effect when unarmed.', 'item:anvil'],
      [ITEMS['music-box'].name, 'Puts enemies to sleep for ten seconds. Most sleeping enemies cannot hurt Koshi, but Robo Snake’s spiked body remains dangerous. A scrolling musical score lasts for the whole effect; another box refreshes ten seconds. Simultaneous timed power-up banners occupy separate rows. Pause freezes the effect and animation.', 'item:music-box'],
      [ITEMS['kitty-cape'].name, 'A green cape like Koshi’s title-screen cape doubles his movement speed for ten seconds, including his current flight. Boost launches double that speed again; conveyors keep their normal pace. A translucent banner of cat heads and lightning bolts scrolls behind the arena for the whole effect. Another cape refreshes ten seconds without stacking. Pause freezes the power and animation; restart clears both. Available for custom-level placements and spawners.', 'item:kitty-cape'],
      ['Surf Board', 'Ride across water without sinking or taking water damage: red lasts 5 seconds, green 15, and blue 30. The horizontal side-view board is drawn in front of Koshi with his body bottom halfway through its thickness, an integer countdown inside, and color turning white evenly from left to right. A new board replaces any board or Ice Skate and restarts its timer without replacing a weapon or equipped item. Only one ride can be active at a time. Pause freezes the timer; lava remains deadly. Available for custom levels and spawners.', ['item:surf-board-red', 'item:surf-board-green', 'item:surf-board-blue']],
      ['Ice Skate', 'A skate with a body-width opening and a protruding toe covers Koshi just below the eyes and hides his whiskers, with its blade close to his body and no hitbox change. He can redirect while moving on ice. Red lasts 5 seconds, green 15, and blue 30. The boot shows an integer countdown and turns white steadily from top to bottom. A new skate replaces any skate or Surf Board and restarts its timer without replacing a weapon or equipped item. Only one ride can be active at a time. Pause freezes the timer; restart clears it. Water and lava are still dangerous. Available for custom levels and spawners.', ['item:ice-skate-red', 'item:ice-skate-green', 'item:ice-skate-blue']],
      [ITEMS.eggplant.name, 'A harmful pickup: subtracts 10 food points, but never lowers your score below zero.', 'item:eggplant'],
      [ITEMS['saw-blade'].name, 'Koshi instantly grows a ring of ears shaped into rapidly spinning saw teeth. His next brick contact other than Cinder or Goal permanently turns the entire current brick shape into Cinder, overriding its contact effects. It shakes, smokes, and fades into concrete, then Koshi returns to normal. Existing Cinder and Goal bricks do not use the saw; extra saw pickups do not stack. Cracker Causeway introduces it.', 'item:saw-blade'],
      [ITEMS.chisel.name, 'A steel blade and wooden handle float beside Koshi. His next touch on a merged brick splits it into separate bricks, all matching the merged brick’s type and attributes, with smoke puffing along the new seams. Touching a single brick does not use it; a different equipped item replaces it, while power-ups can stack. Available for custom-level placements and spawners only.', 'item:chisel'],
      ['Mitt', 'This baseball mitt goes in Koshi’s left-hand item slot and catches one soccer ball at a time. While touching a brick with a ball in the mitt, click anywhere on the board to throw the ball that way without moving Koshi. Blue has three throws, green has two, and red has one. The mitt changes color after each throw and falls away after the last. Switching tools drops the ball, and explosive balls keep their fuses running while held. Available in custom levels and Mitt practice.', ['item:mitt-red', 'item:mitt-green', 'item:mitt-blue']],
      [ITEMS.scrambler.name, 'A wacky purple egg fades every brick to black, then sparkles and smoke burst out as a fast light wave swirls around the board and the shuffled bricks fade back in. Brick positions, sizes, and merged shapes stay put, so a small brick can inherit the attributes of a large one. Available for custom-level placements and spawners only.', 'item:scrambler'],
      [ITEMS['ditto-stamp'].name, 'An orange wooden stamp follows Koshi without sparkles. His first stop after pickup captures that brick’s properties with a press onto its center. The stamp returns beside him with matching ink, then presses onto his next landing brick’s center to copy the properties before contact effects run, preserving destination size and merged shape. Cooldown, Crumbler uses, Toggle counter and spawner state start fresh. Portals never act as sources or consume the stamp; merging Warped bricks can be copied. Spring bounces do not capture a source because Koshi does not stop. Pickup while resting waits for a new landing. Midair redirects keep the captured copy. Extra stamps do not stack. A colored ripple marks the change. A held Saw Blade takes priority and leaves the stamp unused.', 'item:ditto-stamp'],
      ...['pencil', 'wide', 'roller'].map(brush => {
        const variants = Object.entries(ITEMS).filter(([, item]) => item.brush === brush);
        const item = variants[0][1];
        return [
          { pencil: 'Thin Paintbrush', wide: 'Wide Paintbrush', roller: 'Paint Roller' }[brush],
          `Paints the next ${item.paintUses} eligible brick contact${item.paintUses === 1 ? '' : 's'} the brush color: red gives a ${COOLDOWNS.fast}-second cooldown, green ${COOLDOWNS.normal}, and blue ${COOLDOWNS.slow}. It makes the brick ready, preserving its other attributes and merged shape. Matching-color bricks do not spend paint or refresh cooldowns. Goal and Cinder bricks do not spend paint. Spring and Portal contacts count; remaining against a brick does not spend more uses. Another equipped item replaces the brush; power-ups can stack. A Saw Blade takes priority; Ditto Stamp acts before paint. Pause freezes play; restart clears paint. Available for custom levels and spawners only.`,
          variants.map(([type]) => `item:${type}`),
        ];
      }),
      [ITEMS['magic-sunglasses'].name, 'Sparkling rainbow frames fly onto Koshi’s face for ten seconds. All bricks glow in the same cycling colors as the frames. Every selectable brick can be selected despite cooldowns, Toggle locks, or exhausted Crumblers; Cinder and Goal remain unselectable. Clicks do not add cooldowns, spend Crumbler uses, or change Toggle counters. Slime and other contact effects still apply. A translucent rectangle of stars and smiling cats slides behind the arena on a separate row from other active power-up banners; the power ends when it exits, then the glasses fade away. All brick cooldowns finish at expiry; Toggle locks and exhausted Crumblers resume their stored state. Another pair restarts the ten seconds; pause freezes the effect. Switchboard Supper introduces them.', 'item:magic-sunglasses'],
      ['On-screen lifetimes', 'Items and weapons can have an optional lifetime in seconds, starting when they appear. Leave it blank in the editor to keep them until the level ends. Timed objects show a lifetime bar; pause freezes expiry. Pickup does not shorten an equipped sword or power-up effect.'],
      [ITEMS['spooky-mask'].name, 'A red devil mask with yellow snake eyes, small outlined ears, horns and sharp teeth flies onto Koshi’s head for ten seconds. A translucent banner of ghosts and demon heads scrolls behind gameplay throughout the fear effect, on a separate row from other active power-up banners. Enemies look scared and shed flying sweat drops while moving away at a constant pace of 64 units per second. Mice do not rest and Rams do not target or charge while afraid. Wheels stay on the perimeter; Buckets pause their bomb-throwing timer. Most enemies cannot hurt Koshi or launch new attacks while afraid, but Robo Snake’s body remains dangerous. Existing bombs keep animating but cannot damage him during fear. Movement bounds and shields stay unchanged. Sleep overrides fleeing. Normal movement, attacks and damage resume at expiry. Newly spawned enemies are also afraid. Another mask restarts ten seconds; pause freezes the effect, and the mask fades after expiry.', 'item:spooky-mask'],
      ['Pickup sparkle', 'Collected food, items, and swords briefly pop larger, then shrink and fade into a burst of sparkles. Food also shows the points earned.'],
    ],
  },
  {
    title: 'Cooldown bricks',
    practice: 'cooldown',
    sections: [
      ['Steering bricks', `Wait after selecting a brick before selecting it again: blue takes ${COOLDOWNS.slow} seconds, green ${COOLDOWNS.normal}, and red ${COOLDOWNS.fast}. Its surface refills with color along the board boundary. Empty means recharging; fully colored means ready.`, Object.keys(COOLDOWNS).map(kind => `brick:${kind}`)],
      ['Keep moving', 'Cooling bricks stay solid. Use other bricks while one recharges. Brick cooldown color is independent of its slime color.'],
      ['Cinder blocks', 'Grey concrete blocks with two recessed holes are permanently solid. Koshi stops when he runs into one, but you cannot click it to aim. They have no modifiers or contact effects, do not advance Toggle counters, and cannot be absorbed by Warped bricks.', 'special:cinder'],
      ['Soccer goals', 'A goal replaces a boundary brick with white netting and a silver metal frame seen from above. It cannot be selected or changed by power-ups, and cannot be absorbed. Koshi still stops against it. Kick a soccer ball through its board-facing opening to score: the ball disappears in a sparking cloud.', 'special:goal'],
      ['Soccer Ball', 'A soccer ball is a neutral object, not a pickup or enemy. Bump it while moving to kick it; off-center contact changes its direction. It rolls, bounces and gradually stops. Custom levels can also use jumbo balls, which have twice the radius and eight times the mass in ball collisions, and explosive balls with blue (30 seconds), green (15) or red (5) fuses. Explosions hurt Koshi and enemies; jumbo blasts reach twice as far. Yarn balls come in red (5 hits), green (10) and blue (15). Hits from Koshi or another soccer ball make them shrink, change color and leave a fading trail. Each ball can lose at most one hit every quarter second. On the last hit, it shrinks away in a puff of smoke without bouncing. Scoring removes any ball without an explosion.', Object.keys(OBJECTS).filter(type => OBJECTS[type].soccer && !OBJECTS[type].holdsItem && !OBJECTS[type].replicant).map(type => `object:${type}`)],
      ['Container Ball', 'This transparent jumbo ball holds any item or weapon that fits in an Item Case. Koshi catches it in an empty Mitt or kicks it like an ordinary jumbo soccer ball when unarmed. Otherwise, touching it with a weapon shatters the glass and leaves the pickup behind without spending a weapon use. Scoring removes the ball without releasing its contents. Available in custom levels and spawning bricks.', 'object:soccer-ball-container'],
      ['Replicant Ball', 'Marked with a copy icon, Replicant Balls come in normal and jumbo sizes. They roll and bounce normally until they hit another soccer ball. Then they copy its type, size, remaining fuse or yarn hits, and any contained pickup, without copying its position or motion. If two Replicant Balls collide, they copy each other at the same time and swap sizes if different.', ['object:soccer-ball-replicant', 'object:soccer-ball-replicant-jumbo']],
    ],
  },
  {
    title: 'Terrain',
    practice: 'surf-board',
    sections: [
      ['Ice', 'Koshi keeps moving in the same direction while on ice. His latest brick selection is queued until he leaves the ice or stops; once stopped, he can choose a new direction. An Ice Skate lets him redirect immediately while moving on ice.', 'terrain:ice'],
      ['Water', 'Without a Surf Board, Koshi sinks, then reappears near the side where he entered and takes a hit. A Surf Board lets him glide across safely, but if it expires while he is on water, he sinks.', 'terrain:water'],
      ['Lava', 'Koshi sinks and loses the level if he enters lava. Neither a Surf Board nor an Ice Skate protects him from it.', 'terrain:lava'],
      ['Practice', 'Use Try it in the tutorial to practice crossing water with a Surf Board. Choose Ice Skate in the Tutorial to practice steering on ice.'],
    ],
  },
  {
    title: 'Bumpers, bubbles & obstructions',
    practice: 'bumper',
    sections: [
      ['Bumpers', 'Bumpers bounce Koshi and robots on contact. Red increases Koshi’s speed by 25%, green keeps it unchanged, and blue reduces it by 25%. They can also move along Cat Tracks.', Object.entries(OBJECTS).filter(([, object]) => object.bumper).map(([type]) => `object:${type}`)],
      ['Bubbles', `A bubble captures Koshi and holds him at its center: red for ${SLIMES.red.duration} second, green for ${SLIMES.green.duration}, and blue for ${SLIMES.blue.duration}. He cannot steer while trapped; enemies can still hurt him. The bubble then bursts. Matching colors use the same durations as slime.`, Object.entries(OBJECTS).filter(([, object]) => object.bubble).map(([type]) => `object:${type}`)],
      ...Object.entries(OBJECTS).filter(([, object]) => object.catCircle).map(([type, object]) => [
        object.name,
        'A Cat Circle pulls Koshi smoothly to its center, like a bubble, then lets you steer again immediately. The circle stays in place after use. Bricks and bumpers can keep him from reaching it.',
        `object:${type}`,
      ]),
      ['Obstructions', 'Obstructions block Koshi, enemies, soccer balls and Robo Jackolantern fire waves. Koshi slides along their edges. They come in several shapes, colors and patterns, and can move along Cat Tracks. Spiked obstructions damage Koshi once per contact, like Spikes Bricks.', Object.entries(OBJECTS).filter(([, object]) => object.obstruction).map(([type]) => `object:${type}`)],
      ['Destructible obstructions', 'A TNT sign marks a destructible obstruction. A Fireball Turret blast can destroy it; otherwise it blocks objects like any other obstruction.', 'object:obstruction-circle:destructible'],
      ['Cat Tracks', 'Bumpers and obstructions can follow a Cat Track. Open tracks reverse at their ends; closed tracks loop. A yellow or black power-linked track moves only while Power Blocks show the matching color. Switching power pauses or resumes it from its current position; unlinked tracks move continuously.'],
    ],
  },
  {
    title: 'Crumblers & Warped',
    practice: 'crumbler',
    sections: [
      ['Crumblers / cracked-brick pips', 'Jagged Crumblers have limited selections. Each successful selection deepens their chips and cracks and removes one cracked-brick pip. With no pips left, the brick stays solid but cannot be selected until restart. Its cooldown animation stops.', 'brick:crumbler'],
      ['Warped bricks', 'Swirl-patterned Warped bricks absorb one neighboring brick or entire group each successful selection, including around corners. The enlarged surface acts as one brick with the selected owner’s cooldown and attributes and does not shrink over time. An exhausted Warped Crumbler remains enlarged and unselectable. Restart restores starting groups.', 'brick:warped'],
      ['Larger starting bricks', 'Double and triple bricks appear in the campaign. Aim anywhere on their surface: the whole group shares one owner’s cooldown, selection count, and attributes. In the editor, select adjacent bricks and choose an owner before Combine. Groups can cross corners; Cinder combines only with Cinder. Split retains current attributes. Restart preserves saved starting groups. A Portal group counts as one endpoint.'],
    ],
  },
  {
    title: 'Brick surfaces',
    practice: 'slime-red',
    sections: [
      ['Slime', `Drippy icing covers the edge facing the play area. Touching it freezes Koshi: red for ${SLIMES.red.duration} second, green for ${SLIMES.green.duration}, and blue for ${SLIMES.blue.duration}. A matching-color ring drains with the remaining hold; FREE! signals release. Select a brick to move again.`, Object.keys(SLIMES).map(color => `slime:${color}`)],
      ['Springs', 'A wooden platform with grain and a dark outline covers only the arena-facing edge. It reflects Koshi immediately instead of stopping him. Little springs underneath are hidden at rest and appear only while the platform compresses and rebounds on contact. Redirect him mid-bounce to take control.', 'brick:springs'],
      ['Spikes', 'Many white triangular spikes protrude toward the arena. Touching them costs one heart and stops Koshi. Resting against them does not cause more damage; leaving and touching them again does. Swords do not protect against spikes. Level 1-8 introduces them.', 'brick:spikes'],
      ['Conveyor', 'A thin grey, finely toothed belt rotates around the brick. Landing on the arena-facing edge carries Koshi in the arrow direction until the belt ends or another brick blocks him. Warped conveyors carry him around connected corners without stopping. Select another brick to steer away while riding. The editor offers clockwise and counterclockwise belts; Level 2-1 introduces them.', 'brick:conveyor'],
      ['Portal pairs', 'Misty colored smoke and a matching glowing oval mark paired portals: red, orange, yellow, green, blue, or purple. Touch one to emerge just outside the other brick, moving perpendicular into the arena. If a corner exit overlaps the adjacent wall, the oval shifts along the brick to the first clear position, so Koshi launches straight out without sticking. A short lockout prevents immediate return loops. If its partner is absorbed, the entrance acts as a solid landing. Cooling, exhausted, and Toggle-disabled portals still transport. Portal is separate from the neighbor-absorbing Warped attribute.', Object.keys(PORTALS).map(color => `special:portal:${color}`)],
      ['Toggle switches', 'The switch resembles a colored pill with a white sliding button and a countdown inside. Red starts at 1, green at 2, blue at 4. Every successful brick activation counts, including the Toggle itself. Initially disabled; at zero it enables. The next successful activation disables it and resets its countdown. Clicking a disabled or cooling brick does not count. Toggle only controls selection: disabled toggles cannot be selected, but their contact surfaces still work.', [1, 2, 4].map(count => `special:toggle:${count}`)],
      ['Power Blocks', 'A circular black-and-yellow power icon sits on a normal red, green, or blue steering brick. Selecting any Power Block successfully switches all Power Blocks together between a yellow circle with a black power symbol (off) and a black circle with a yellow symbol (on). The editor sets their shared starting color; restart restores it. Steering and recharge time stay unchanged. Contact and failed clicks do not switch power. Hazard Bricks with a yellow or black border operate only while Power Blocks match that color.', 'special:power'],
      ['Laser Hazard', 'A red laser shines straight inward. Koshi can cross it, but takes damage. Hazards operate without contact and never damage enemies.', 'special:hazard:laser'],
      ['Flame Hazard', 'Orange and yellow flames damage Koshi on the brick surface.', 'special:hazard:flame'],
      ['Missile Hazard', 'Missiles track Koshi and explode on impact. Dodge them into a brick, obstruction, or bumper. The default firing interval is 10 seconds after the brick appears on screen; it can be edited.', 'special:hazard:missile'],
      ['Bubble Gun Hazard', 'Colored bubble guns trap Koshi like ordinary bubbles. All bubble guns pause firing until he escapes. The default firing interval is 3 seconds and can be edited.', ['red', 'green', 'blue'].map(color => `special:hazard:bubble-${color}`)],
      ['Bumper Gun Hazard', 'Colored bumper guns fire bumpers that bounce Koshi with the normal color speed modifiers. The default firing interval is 3 seconds and can be edited.', ['red', 'green', 'blue'].map(color => `special:hazard:bumper-${color}`)],
      ['Obstructor Gun Hazard', 'Fires bumper-sized obstructions with an editable color and pattern. They shove Koshi without damage but crush him if they pin him against a brick. The default firing interval is 3 seconds and can be edited.', 'special:hazard:obstructor'],
      ['Power-linked Hazard Bricks', 'Any hazard can have a yellow or black border. It operates only while Power Blocks show the matching color; hazards without a border operate continuously. Each hazard type is shown with both borders below.', Object.keys(HAZARDS).flatMap(type => ['yellow', 'black'].map(power => `special:hazard:${type}:${power}`))],
      ['Spawning bricks', 'An item-colored icon with a thin dark outline and dark rainbow glow indicates food, a sword, a robot, a heart, or a power-up. Sword colors distinguish brown wood, green patinated bronze, silver, and gold. Touch the brick to spawn exactly one item at a random safe location; clicking alone does nothing. A held Battery can recharge a used spawner on a new touch. Wheels spawn on the inner perimeter. Restart restores spent spawners. Food lifetime is configured in the editor.', 'special:spawner'],
      ['Laser Turret', 'Touch the brick to enter its transparent blue dome, then click or tap to aim and fire. Lasers hit every enemy along a straight line. The turret allows three shots or 10 seconds, then releases Koshi; a counter and shrinking red arc show what remains. Pickups are unaffected. A Battery recharges a used turret on a new touch. Level 3-4 introduces it.', 'special:turret:laser'],
      ['Fireball Turret', 'Touch the brick to enter its transparent blue dome, then click or tap to aim and fire. Fireballs explode and damage nearby enemies and can destroy destructible obstructions. The turret allows three shots or 10 seconds, then releases Koshi; a counter and shrinking red arc show what remains. Pickups are unaffected. A Battery recharges a used turret on a new touch. Level 3-9 introduces it.', 'special:turret:fireball'],
      ['Boost launches', 'When Koshi rests physically against a Boost brick, his wide-open mouth and eyes glow red to signal that his next successful launch travels at twice normal speed. A fireball overlays him and hits robots like a sword without spending equipped sword charges; shielded robots still require multiple hits. The boost ends when he stops or another brick is successfully selected. Failed selections do not cancel it; Spring bounces and Portal travel preserve it. Level 2-4 has no swords: use Boost to fight.', 'special:boost'],
      ['Barrier fences', 'Successfully selecting a Barrier brick extends a dark green translucent fence from its center, perpendicular to its surface. It grows until it reaches a brick or another fence. Select it again once ready to retract it. Fences block all enemies and Bucket bombs, but Koshi passes through freely. Available for custom levels; the campaign is unchanged.', 'special:barrier'],
      ['Contact is not a selection', 'Slime, Springs, Spikes, Conveyor, Portal, Spawning, Boost, and Turret work even on cooling, exhausted, or Toggle-disabled bricks. Contact does not consume cooldowns or C uses. These surfaces replace one another, but can combine with Toggle, Crumbler, and Warped attributes.'],
    ],
  },
  {
    title: 'Food & healing',
    practice: 'food',
    sections: [
      ...Object.entries(FOODS).map(([type, food]) => [`${food.icon} ${food.name} / +${food.value}`, `Adds ${food.value} food point${food.value === 1 ? '' : 's'} when touched. Food may appear alone, in lines, in circles, or scattered around the arena.`, `food:${type}`]),
      ['Food expires', 'The small bar above food shows its remaining lifetime. Expired snacks disappear; pause freezes their lifetime.'],
      ['Hearts', 'Koshi starts with three hearts. From campaign Level 1-4 onward, filling the Next: earned/cost food meter creates a pink cloud, then a healing heart one second later. The level sets its heart cost so all available food generates at most five hearts. Touch a heart to restore one, capped at three. Custom levels can change or disable this cost.', 'heart'],
    ],
  },
  {
    title: 'Robots & swords',
    practice: 'snake',
    sections: [
      ['Robo Mouse', 'Mice patrol at 75 board units per second in curved paths and periodically stop to bare their two large front teeth. They do not chase or shoot.', 'enemy:mouse'],
      ['Robo Wheel', 'Wheels roll along the inner perimeter. Intercept them near a wall while armed.', 'enemy:wheel'],
      ['Robo Ram', 'Grey metal robots with broad curling horns, red pixel eyes, and yellow teeth wander slowly, then pause as their eyes sparkle and aim at Koshi. They line up and charge quickly in a straight line. Dodge the rush or catch it with a sword. A ram ricochets off bricks and loses some speed with each bounce.', 'enemy:ram'],
      ['Robo Bucket', 'Buckets wander slowly with waving arms and randomly shoot blue bombs from their mouths. Bombs bounce off bricks and explode after three seconds; only their growing red flame circles can hurt Koshi. Defeat a bucket to squish it flat and pop its bombs.', 'enemy:bucket'],
      ['Robo Ball', 'An orange robot basketball with dark grey seams, beady red eyes and a rectangular grey tooth grate. It travels in straight lines at 120 board units per second, bouncing off bricks, fences and other enemies. On defeat it shrivels, pops its eyes into the air and fades. Sleep and fear affect it like other robots. Available for custom levels.', 'enemy:ball'],
      ['Robo Jackolantern', 'An orange pumpkin robot with grey mechanical eyes and an antenna instead of a stem. It wanders slowly, pauses for a half-second warning, and stomps every four seconds. A square fire ring expands from the stomp location at 120 board units per second. Touching it costs one heart. Bricks, barriers and obstructions extinguish only the blocked portions; the rest keeps growing. Fear prevents stomps and fire damage; sleep freezes it. On defeat its yellow nose and mouth dim grey, its antenna snaps, and the pumpkin bursts into pieces. Available for custom levels.', 'enemy:jackolantern'],
      ['Robo Snake', 'A long grey robot follows the inner perimeter at the same pace as a Wheel. It has four segments: a yellow-eyed head with black slit pupils and a flicking forked tongue emerging beneath its shell, then spiked panels with a grey plus sign, thin oval buttons and unlettered red circular buttons. Large symmetric grey shapes and red stripes decorate the segments. Only its head can be attacked with a sword or Boost; body contacts hurt Koshi even while the snake is asleep or afraid, respecting normal damage invulnerability. Fear makes it flee slowly along the border; sleep stops it. On defeat its segments fall apart and fade, and its tongue spins away. Available for custom levels.', 'enemy:snake'],
      ['Robo Goalie', 'An egg-shaped robot with three antenna hairs, a long metal nose, and a colorful striped soccer jersey with badges. He spawns at a normal enemy location or custom marker, then moves slowly toward the nearest teamless or team Enemy Goal brick to guard it. He ignores team Koshi goals. If his goal is removed, he travels to the nearest remaining eligible one. Once there, he moves across its mouth to intercept incoming soccer balls. He gently sways around his defensive target, proactively tracking nearby balls and anticipating their rolling motion; incoming scoring threats take priority. Overlapping goalies draw with the lowest on screen in front. He cannot hurt Koshi, but swords and Boost can destroy him; shields work normally. Music Box freezes him, and Spooky Mask makes him retreat along the goal mouth rather than leaving it. On defeat his jersey falls, revealing a plain mechanical shell; he blushes pink, then explodes. Without any eligible Goal brick he immediately plays that defeat animation without awarding points. Available in custom levels and enemy spawners; Level 3-1 introduces him.', 'enemy:goalie'],
      ['Robo Striker', 'A mustached soccer robot in the Goalie’s striped jersey. He pauses, lines up behind a soccer ball, and accelerates toward it to shoot at a team Koshi goal. After impact he pauses for 1.2 seconds, then wanders for five seconds before targeting another ball. Without a ball he wanders; without a team Koshi goal he is defeated without points. He cannot hurt Koshi, but weapons and Boost can defeat him. Shields, Music Box and Spooky Mask work normally. His jersey falls off before he blushes and explodes. Available in custom levels and enemy spawners.', 'enemy:striker'],
      ['Robo Snail', 'The green, spiral-shelled Snail wanders continuously and does not pause like a Mouse. Defeating it freezes all brick cooldowns for 20 seconds; cooldowns already running resume afterward, and new ones wait until the freeze ends. Available in the campaign and custom levels.', 'enemy:robo-snail'],
      ['Robo Fly', 'A small mechanical insect with fluttering metal wings, red sensor eyes and six legs. It flies continuously through the arena in curving paths at 105 board units per second and never pauses. Its quick turns make it dangerous to approach, but a sword or Boost can defeat it. Available in custom levels and enemy spawners.', 'enemy:robo-fly'],
      ['Robo Trash Bin', 'This floating green bin rocks as it wanders. Every 3 to 5 seconds it claims a plain-surface steering brick, turns feet-first as it approaches, and pours for three seconds, coating the brick in equally likely red, green or blue slime. Bins skip merged groups with a non-slime surface on any member and abandon targets that gain a non-slime surface. If a bin moves too slowly, it releases its target, moves away from nearby obstacles for two seconds, and tries another brick. Bins stay inside the boundary bricks and push one another according to a stable random priority. On scrolling boards they target visible bricks. Sleep pauses them and fear interrupts their pour. Available in custom levels and enemy spawners.', 'enemy:robo-trash-bin'],
      ['Robo Moon', 'A purple crescent with dark craters and an animated yellow face. It wanders without chasing Koshi, then stops and smoothly becomes a full moon with a yellow aura. Purple water creeps in behind the bricks from every level border, reaching just past their inner surfaces. It holds for one second, then the glow stops and the water retreats. Only once the water is gone does the moon shrink back into a crescent and wander again. Water hurts on contact, including during retreat. Swords and Boost defeat the moon and immediately send its tide back. Music Box pauses its cycle; Spooky Mask makes it flee and sends an active tide back. Available in custom levels and enemy spawners.', 'enemy:robo-moon'],
      ['Robo Star', 'A chubby pink star with an antenna, big blinking eyes and a happy grin. It rocks as it floats, then stops and implodes into a purple-black vortex. The black hole bends moving Koshi toward it even from across the board, and pulls harder up close. It reforms after five seconds, or as soon as Koshi touches it. Strike it with a sword while it is a star.', 'enemy:robo-star'],
      ['Robo Sharpshooter', 'A grey robot in pink clothes with dark pink-tinted sunglasses and a crossbow. He wanders generally away from Koshi, pauses, and his glasses glimmer for one second before he fires three arrows. Each arrow aims at Koshi when fired, with a little variation. Arrows hurt Koshi and stop at bricks, barriers, obstructions and bumpers. Sleep pauses the robot; fear interrupts its attack while it flees. Defeat makes him frown, lose his glasses, split and explode. Available in custom levels and enemy spawners.', 'enemy:robo-sharpshooter'],
      ['Robo Cat Lady', 'A grey robot with blocky blue hair, red square glasses and a navy laser pointer. She wanders slowly, then stops to aim for three seconds. When a red star appears at the end of the dotted line, Koshi steers toward it without using a brick activation. Brick inputs cannot redirect him while the laser is active. The laser ends if he stops, its owner is defeated, or a different Cat Lady takes over with another shot. She aims at random half the time; otherwise she aims toward a spiked or slimed brick, a stationary bubble or another enemy, if present. Available in custom levels and enemy spawners.', 'enemy:robo-cat-lady'],
      ['Robo Crab', 'A grey robot with red arms and pincers and blinking green pixel eyes. Each crab shuffles back and forth horizontally or vertically, alternating between 45 and 150 board units per second. Each speed lasts a random 3 to 15 seconds; a wide-open mouth warns during the final 0.65 seconds before either change. Defeat it with a sword or Boost: its eyes and pincers fly off, it opens a big frown, and a smoke puff fades away. Sleep and fear work normally. Available in custom levels and enemy spawners.', 'enemy:robo-crab'],
      ['Robo Octopus', 'A robot octopus that lives only in water terrain, in red and blue varieties that both have yellow pixelated eyes. While it swims underwater only a small oval shadow is visible, and it can neither hurt Koshi nor be hurt. It pops out of the water and stays still to shoot once at Koshi: the red octopus fires a slow fireball that stops only at a brick, an obstruction or Koshi; the blue octopus fires one ordinary bubble of random color. After shooting it pauses for 2 seconds, then dives back underwater. Weapons and Boost defeat it while surfaced — much easier to reach with a Surf Board. Sleep freezes it; fear keeps it hiding underwater. Available in custom levels and enemy spawners.', ['enemy:robo-octopus-red', 'enemy:robo-octopus-blue']],
      ['Robo Love Bug', 'Pink wings form a purple heart beneath a dark grey head with square red eyes, dark red legs and antennae. Love Bugs shuffle and bounce like Robo Balls at 120 board units per second. Swords, hammers, Boost and turret attacks cannot damage them or their shields, but explosive soccer balls can. Alternatively, isolate them with Barrier fences: a lone visible Love Bug, or the only bug in a closed barrier region, dies automatically. An open route around a fence still connects companions; other enemy types and spawn previews do not count. Its eyes swell with blue tears, then its head and two wings split apart before a Wheel-style explosion. Sleep and fear affect movement but do not prevent isolation. Available in custom levels, spawners and barrier practice.', 'enemy:robo-love-bug'],
      ['Robo Cow', 'The Cow walks only along the board perimeter. After walking past several brick lengths, it stops to eat a boundary brick; after five seconds, that brick and its merged group become Cinder. Cinder and Goal bricks cannot be eaten. A Spooky Mask cancels eating and makes it flee. It can be defeated with a sword or Boost.', 'enemy:robo-cow'],
      ['Robo Unicorn', 'The Unicorn pauses to aim, then charges toward the nearest food and eats it. With no food left, it turns red and moves faster. Protect your food and use a sword or Boost to defeat it.', 'enemy:robo-unicorn'],
      ['Robo Koshi', 'This robotic copy waits one second, rushes to the place Koshi stood when it spawned, then follows Koshi’s recorded path a short time behind. Keep moving or change direction to avoid meeting your own trail; a sword or Boost can defeat it.', 'enemy:robo-koshi'],
      ['Tom the Toaster', 'Boss levels have one boss and no time limit. Dodge Tom’s spinning toast and rapid straight-line ricochets with no warning path. His charged attack fires blue toast that turns a non-Cinder brick blue, then black toast that destroys a non-Boost brick. After one to four attacks, his eyes scroll ERROR! and he rocks gently. Launch from a Boost brick to hit him then. Six hits empty his health bar; his death animation finishes before Koshi celebrates.', 'enemy:boss'],
      ['Tom the Frog', 'A grey-green boss with yellow pixel eyes. Dodge his jump: his shadow follows Koshi for two seconds, then locks for 0.325 seconds before he slams down. Five quick blinks warn of a straight tongue shot; hitting a brick makes it pause for a second, then sweep a fixed-length quarter turn toward Koshi. Guide the tongue through wandering flies so he eats them. Every eaten fly opens an eight-second sleep with scrolling ZZZZ... eyes. Hit him with a sword once per sleep; he bounces away after each non-final hit. Six flies can provide the six hits needed to win. He also fires randomly colored slime balls at bricks. Up to three flies arrive every 5–15 seconds, steer away from bricks within two Koshi widths, and one in five carries a heart Koshi can free by destroying it. Bronze swords keep arriving every 10–20 seconds until three are in play.', 'enemy:tom-frog'],
      ['Damage & defeats', 'Unarmed contact with hostile robots costs one heart; Robo Goalie and Robo Striker are harmless. After damage, Koshi looks upset and blinks red for exactly one second of protection from robots and spikes. When his normal face and colors return he can take damage again. Further contacts do not extend protection; pause freezes it. Staying overlapped does not repeatedly hurt, but separating and colliding again can. At zero hearts the level ends. Collect a sword, then approach an attackable robot to strike automatically. Love Bugs require Barrier isolation instead and can hurt Koshi even while he holds a weapon.'],
      ['Swords', 'Wood has 1 hit, bronze 3, silver 5, and gold 10. Each hit, including a shield hit, spends one use. Cannot damage Love Bugs or Tom the Toaster.', Object.entries(WEAPONS).filter(([, weapon]) => !weapon.hammer && !weapon.axe && !weapon.ropeDart).map(([type]) => `weapon:${type}`)],
      ['Hammers', 'Bronze has 3 hits, silver 5, and gold 10. Each contact spends as many hits as possible to damage an enemy shield or defeat an unshielded enemy, using no more hits than needed. Cannot damage Love Bugs or Tom the Toaster.', Object.entries(WEAPONS).filter(([, weapon]) => weapon.hammer).map(([type]) => `weapon:${type}`)],
      ['Axes', 'Silver lasts 6 seconds and gold 12, with unlimited strikes. Each contact deals one hit, including shield hits. The shaft turns white as the timer runs out; an Anvil refills it. Pause freezes the timer. Cannot damage Love Bugs or Tom the Toaster.', Object.entries(WEAPONS).filter(([, weapon]) => weapon.axe).map(([type]) => `weapon:${type}`)],
      ['Rope Darts', 'Bronze has 3 shots, silver 5, and gold 10. Select a brick while resting to fire along the selected line. One shot deals one hit to each enemy crossed. Koshi waits until the dart hits a brick, obstruction or bumper, then is pulled toward it to collect it. Normal surface effects still apply. Moving clicks steer without firing; no new shot until collection. No automatic melee damage. Cannot damage Love Bugs or Tom the Toaster.', Object.entries(WEAPONS).filter(([, weapon]) => weapon.ropeDart).map(([type]) => `weapon:${type}`)],
      ['One weapon at a time', 'Every collected weapon replaces your current weapon and resets its hit count, shots or timer. A weaker weapon can reduce your remaining capacity. Weapons stop working immediately when their strikes or time run out, then fade away over 0.55 seconds. The final Rope Dart shot finishes its pull before fading. Uncollected weapons remain until their optional on-screen lifetime expires, or until the level ends.'],
    ],
  },
  {
    title: 'Spawn warnings',
    practice: 'warnings',
    sections: [
      ['Purple cloudy skull / enemy', 'Materializes at each robot’s starting location one second before it appears. Wheel warnings sit on the inner perimeter. Keep clear unless armed.'],
      ['Golden swirl / weapon', 'Grows from a point and dissipates over one second to reveal a sword at the same location.'],
      ['Twinkling star / food', 'A bright pinpoint grows into a star and fades over one second before food appears. Each snack in a pattern gets its own warning.'],
      ['Pink sparkling cloud / heart', 'Appears when food reaches the healing threshold. One second later, a healing heart appears at the same location.'],
      ['Safe previews', 'Warnings cannot hurt or be collected. They freeze with pause and do not alter spawn times. Spawns within the first second have shortened warnings; time-zero objects appear immediately.'],
    ],
  },
  {
    title: 'Objectives',
    practice: 'objectives',
    sections: [
      ['Campaign win conditions', 'The first 48 main campaign levels introduce one concept each, optional World 3S adds 12 challenge levels that combine them, and World 4 opens with a two-minute autoscrolling demo. Some require food points, enemy points, soccer goals, combined targets, or survival until time runs out. The briefing and gold HUD counters show the targets; combined progress follows the least-complete objective.'],
      ['Custom win conditions', 'Choose any combination of food, enemy and soccer-goal targets, or survive until the timer reaches zero. Every level starts with an objectives popup and a Start button. Required score counters show / target in gold; survival highlights the countdown in gold. All required scores must be reached.'],
      ['Boom Helmet activation limit', 'An optional level difficulty limit equips a round blue helmet with a bomb fuse when you press Start. It falls onto Koshi’s head and shows remaining activations in black inside a white circle. Each successful brick selection spends one, including redirections and sunglasses selections. Failed clicks and physical brick contacts spend nothing. At zero it explodes immediately and Koshi dies, even while invulnerable. Boom Time pickups add charges before that happens. Pause freezes the helmet; restart restores the limit. Survival and combined score objectives can both use a helmet.', 'special:boom-helmet'],
      ['Enemy shields & score', 'Blue shields take 4 hits, green 3, red 2, and unshielded enemies 1. Hits downgrade blue to green to red to none. After a hit, enemies blink between red shades and are protected for the same one second as Koshi. Destroying an enemy awards its original hit count in enemy points; partial hits earn nothing.'],
      ...LEVELS.map(level => [
        `Level ${level.number}`,
        `${levelObjective(level)}.`,
      ]),
      ['Losing & retrying', 'Running out of time without meeting score targets, losing all hearts, or leaving the board ends an attempt. Reaching the time limit alive wins a survival level. Restart restores bricks, hearts, objects, and timers. Boss objectives are not implemented yet.'],
      ['Make your own', 'The level editor creates portable levels with timed food, robots, weapons, power-ups, and brick attributes. Playtest links work without a server.'],
    ],
  },
];

const LESSONS = [
  { id: 'aim', title: 'Aim & stop', instruction: 'Tap the outlined brick. Koshi travels to it and stops. Objects are collected along the way, not by tapping them.' },
  { id: 'redirect', title: 'Redirect in flight', instruction: 'Tap any brick, then quickly tap a DIFFERENT brick before Koshi stops. You can change course mid-flight.' },
  { id: 'food', title: 'Collect food', instruction: 'Tap the outlined brick to travel through all three strawberries. Watch the food counter rise.' },
  { id: 'cooldown', title: 'Brick recharge', instruction: `Use the outlined red fast brick, then wait for its ${COOLDOWNS.fast}-second full-surface refill. Green normal bricks take ${COOLDOWNS.normal} seconds and blue slow bricks take ${COOLDOWNS.slow} seconds. Other ready bricks remain available while one recharges.` },
  { id: 'crumbler', title: 'Crumblers', instruction: 'Use the outlined Crumbler twice: go to it, go to the opposite brick, then return after it recharges. When its cracked-brick pips are gone, it is solid but permanently unselectable.' },
  { id: 'warped', title: 'Warped bricks', instruction: 'Select the outlined Warped brick and watch it permanently absorb a neighbor.' },
  ...['red', 'green', 'blue'].map(color => ({
    id: `slime-${color}`, title: `${color[0].toUpperCase() + color.slice(1)} slime`,
    instruction: `Touch the outlined slime brick. Steering locks for ${SLIMES[color].duration} second${color === 'red' ? '' : 's'} while the ring drains. Wait for FREE!, then pick a brick to leave.`,
  })),
  { id: 'springs', title: 'Springs', instruction: 'Aim at the outlined brown Spring. Koshi bounces instead of stopping. Try redirecting him during the bounce.' },
  { id: 'mouse', title: 'Swords & Robo Mouse', instruction: 'Choose a weapon below, then aim at the outlined brick. Pick up the weapon before reaching the mouse; attacks are automatic. Try each sword, hammer or axe with Retry.' },
  { id: 'cat-shield', title: 'Cat Shields', instruction: 'Collect the blue Cat Shield, then touch the Robo Mouse. It absorbs three hits, changing blue to green to red before it breaks; your hearts stay full.' },
  { id: 'wheel', title: 'Robo Wheel', instruction: 'Aim at the outlined brick to collect a sword and intercept a wheel at the inner perimeter. Unlike a mouse, it keeps rolling along the wall.' },
  { id: 'goalie', title: 'Robo Goalie', instruction: 'Collect a sword and intercept the Goalie. It guards a Goal and cannot hurt Koshi, but it can block soccer shots.' },
  { id: 'striker', title: 'Robo Striker', instruction: 'Collect a sword and intercept the harmless Striker before he pushes the soccer ball into the team Koshi Goal.' },
  { id: 'robo-snail', title: 'Robo Snail', instruction: 'Collect a sword and defeat the continuously wandering Snail. Watch every brick cooldown freeze for 20 seconds after the defeat.' },
  { id: 'robo-fly', title: 'Robo Fly', instruction: 'Collect a sword and intercept the small Robo Fly. Its quick curved flight never pauses, so aim ahead or use Boost when it comes close.' },
  { id: 'robo-trash-bin', title: 'Robo Trash Bin', instruction: 'Collect a sword and intercept the floating Trash Bin before it pours colored slime onto a brick.' },
  { id: 'robo-moon', title: 'Robo Moon', instruction: 'Collect a sword and defeat Robo Moon. Keep clear of the purple water when it becomes a glowing full moon.' },
  { id: 'robo-sharpshooter', title: 'Robo Sharpshooter', instruction: 'Collect a sword and intercept the Sharpshooter. Watch for his glimmering glasses, then dodge his three aimed arrows.' },
  { id: 'robo-crab', title: 'Robo Crab', instruction: 'Collect a sword and intercept the shuffling Crab. Its wide-open mouth warns before switching between slow and fast patrols.' },
  { id: 'robo-octopus-red', title: 'Red Robo Octopus', instruction: 'Collect the Surf Board and a sword, then strike the Red Robo Octopus while it floats on the surface to shoot fireballs. Underwater it is only a harmless shadow.' },
  { id: 'robo-octopus-blue', title: 'Blue Robo Octopus', instruction: 'Collect the Surf Board and a sword, then strike the Blue Robo Octopus while it floats on the surface to shoot bubbles. Underwater it is only a harmless shadow.' },
  { id: 'robo-love-bug', title: 'Robo Love Bug', instruction: 'Select the outlined Barrier brick and let its fence cross the arena. Separate the two Love Bugs: attacks cannot defeat them, but each dies when isolated.' },
  { id: 'robo-cow', title: 'Robo Cow', instruction: 'Collect a sword and intercept the Cow on the perimeter. If left alone, it eats a boundary brick and turns it into Cinder after five seconds.' },
  { id: 'robo-unicorn', title: 'Robo Unicorn', instruction: 'Collect a sword and intercept the Unicorn. It aims at and eats food; with no food left it turns red and speeds up.' },
  { id: 'robo-koshi', title: 'Robo Koshi', instruction: 'Collect a sword, keep moving, and watch the robotic copy return to the place you stood before following your path.' },
  { id: 'boss', title: 'Tom the Toaster', instruction: 'Practice the boss fight. Dodge toast and rapid ricochets without warning paths. Blue toast turns bricks blue; black toast destroys them. Rest at a Boost brick, then launch through Tom when his eyes scroll ERROR! Six hits defeat him; swords cannot help.' },
  { id: 'tom-frog', title: 'Tom the Frog', instruction: 'Guide Tom’s tongue into flies. After every fly he eats, he sleeps for eight seconds. Collect a bronze sword and hit him once per sleep. Dodge his locked jump shadow, tongue sweeps and slime shots. Six flies can provide the six sword hits needed to win.' },
  { id: 'ram', title: 'Robo Ram', instruction: 'Collect the sword, then watch the ram pause as its eyes sparkle and it aims at Koshi. It lines up before a fast straight charge. Avoid the rush or intercept it while armed; bricks make it ricochet and slow down.' },
  { id: 'bucket', title: 'Robo Bucket', instruction: 'Collect a sword and intercept the bucket. Its blue bombs bounce harmlessly for three seconds before their expanding red flames can hurt you.' },
  { id: 'ball', title: 'Robo Ball', instruction: 'Collect a sword and intercept the bouncing basketball robot. It rebounds off walls and other enemies; defeat it to see it shrivel and pop its eyes into the air.' },
  { id: 'jackolantern', title: 'Robo Jackolantern', instruction: 'Collect a sword and intercept the pumpkin robot. Watch its half-second stomp warning: square fire waves grow until blocked by bricks, fences or obstructions.' },
  { id: 'snake', title: 'Robo Snake', instruction: 'Collect a sword and intercept the snake’s head at the inner perimeter. Avoid its three spiked body panels: they cannot be attacked and remain dangerous even during sleep or fear.' },
  { id: 'soccer', title: 'Soccer balls & goals', instruction: 'Select the outlined brick to bump the soccer ball off-center and kick it into the neighboring silver goal. Balls are not collected; watch the Goals counter and scoring spark cloud.' },
  { id: 'cat-circle', title: 'Cat Circles', instruction: 'Steer into the Cat Circle. Koshi glides to its center, then you can immediately click another valid brick to leave. The circle stays in place; bricks and bumpers can block the way.' },
  { id: 'healing', title: 'Heal with food', instruction: 'You have two hearts and 9 food. Collect the strawberry to reach 10, then head back along your route to collect the healing heart.' },
  { id: 'warnings', title: 'Spawn warnings', instruction: 'Wait for the skull, swirl, and star at 2 seconds. They reveal objects at 3 seconds. Then aim at the outlined brick to collect the snack.' },
  { id: 'pause', title: 'Pause & resume', instruction: 'Open the exit button, then choose Cancel (or press Escape twice). The clock, movement, previews, and all brick timers freeze while paused.' },
  { id: 'objectives', title: 'Two goals to win', instruction: 'Aim at the outlined brick to collect a sword, one food, and defeat one robot. BOTH goals are required to complete this practice challenge.' },
  { id: 'portal', title: 'Portal pairs', instruction: 'Aim at the outlined purple Portal. Koshi emerges just outside its partner and moves straight into the arena. At a corner, the glowing oval shifts along the brick until the exit clears the neighboring wall. Matching smoke identifies pairs.' },
  { id: 'toggle', title: 'Toggle switches', instruction: 'The outlined red Toggle starts at 1. Successfully activate another brick to reach zero and enable it. The next successful activation, including the Toggle itself, disables it again.' },
  { id: 'spawner', title: 'Spawning bricks', instruction: 'Aim at the outlined spawning brick and physically touch it. Its rainbow-glowing heart outline turns dark grey as one healing heart appears at a random safe location. Merely clicking is not enough.' },
  { id: 'turret', title: 'Turret bricks', instruction: 'Touch the outlined Laser Turret to enter its dome. After the entry animation, aim and fire at the robot; turrets have three shots or ten seconds before releasing Koshi.' },
  { id: 'hazard', title: 'Hazard Bricks', instruction: 'Touch the outlined Flame Hazard, then leave it quickly. Fire damages Koshi even when he rests against it. Hazard Bricks do not harm enemies; optional black or yellow borders make their operation depend on matching Power Blocks.' },
  { id: 'boost', title: 'Boost launches', instruction: 'Koshi rests against the outlined Boost. Select a brick across the board to launch at double speed in a fireball, defeating the robot on the way. Another successful selection ends the boost.' },
  { id: 'barrier', title: 'Barrier fences', instruction: 'Select the outlined fence brick to extend its barrier. Koshi passes through, but enemies and bombs cannot. Select it again after its cooldown to retract the fence.' },
  { id: 'spikes', title: 'Spikes', instruction: 'Touch the outlined white Spikes. You lose one heart and stop, even with a sword. Wait against them: they cannot hurt again until you leave and touch them again. Then select another brick to leave.' },
  { id: 'conveyor', title: 'Conveyor belts', instruction: 'Touch the outlined grey Conveyor and watch Koshi ride along its arrows. Then select another brick to move away; you can redirect even while riding. Belts can run clockwise or counterclockwise; larger Warped belts can carry him around corners.' },
  { id: 'cinder', title: 'Cinder blocks', instruction: 'Koshi starts stopped against a grey Cinder block. It is solid but cannot be selected or absorbed, and has no special effects. Tap the outlined brick across the board to leave the Cinder and land safely.' },
  { id: 'larger', title: 'Larger bricks', instruction: 'Aim anywhere on the outlined double brick. Both segments share one cooldown and the owner’s attributes; they are not separate targets. Land on it and watch the entire surface recharge together.' },
  { id: 'warped-crumbler', title: 'Warped Crumblers', instruction: 'Select the outlined Warped Crumbler once. It absorbs a neighbor but uses its last selection. With no cracked-brick pips, it stays solid, enlarged, and unselectable until restart.' },
  { id: 'bumper', title: 'Bumpers', instruction: 'Aim through the red bumper. It bounces Koshi away and increases his speed; green preserves speed and blue reduces it.' },
  { id: 'bubble', title: 'Bubbles', instruction: 'Touch the blue bubble and wait until it releases Koshi. Bubbles hold for the matching slime duration: blue 5 seconds, green 3, red 1.' },
  { id: 'obstruction', title: 'Obstructions', instruction: 'Steer into the fixed circle, then choose another brick to route around it. Obstructions block Koshi, robots, and soccer balls.' },
  { id: 'cookie', title: 'Smiley Cookie', instruction: 'Collect the Smiley Cookie and travel through the strawberries. It attracts food on screen and just beyond its edges while Koshi keeps moving.' },
  { id: 'stopwatch', title: 'Stopwatches', instruction: 'Collect the red Stopwatch to add ten seconds to the level clock. Green adds 30 seconds; blue adds 60.' },
  { id: 'boom-time', title: 'Boom Times', instruction: 'Collect the blue Boom Time before steering. It adds eight activations to this practice helmet; red adds one and green adds three.' },
  { id: 'battery', title: 'Battery recharge', instruction: 'Collect the Battery, then touch the already-used heart spawner to spend it and make the spawner produce an item again.' },
  { id: 'music-box', title: 'Music Box', instruction: 'Collect the Music Box to put the nearby robot to sleep for ten seconds. Sleeping enemies are usually harmless; watch out for the Robo Snake’s body.' },
  { id: 'spooky-mask', title: 'Spooky Mask', instruction: 'Collect the mask to frighten the robot. Enemies flee and most attacks stop for ten seconds; the Robo Snake’s body remains dangerous.' },
  { id: 'kitty-cape', title: 'Kitty Cape', instruction: 'Collect the cape and steer. Your current movement and the next launches travel at double speed for ten seconds.' },
  { id: 'surf-board', title: 'Surf Board', instruction: 'Aim at the outlined brick to collect the red board and glide across the water. Red lasts 5 seconds, green 15, and blue 30; the number and fading board color show the time remaining.' },
  { id: 'ice-skate', title: 'Ice Skate', instruction: 'Aim at the outlined brick to collect the skate, then select another brick while moving on ice to turn immediately. Red lasts 5 seconds, green 15, and blue 30; the boot turns white from top to bottom as time runs out.' },
  { id: 'magic-sunglasses', title: 'Magical Sunglasses', instruction: 'Collect the glasses while traveling, then select the outlined recharging brick. Sunglasses bypass cooldowns, but Cinder and Goal bricks remain unselectable.' },
  { id: 'eggplant', title: 'Eggplant', instruction: 'Collect the Eggplant to see its penalty: it subtracts ten food points, but never takes your score below zero.' },
  { id: 'saw-blade', title: 'Saw Blade', instruction: 'Collect the Saw Blade, then touch the outlined brick. Its whole merged shape becomes permanent Cinder.' },
  { id: 'chisel', title: 'Chisel', instruction: 'Collect the Chisel, then touch the outlined merged brick. It splits into individual bricks with matching attributes.' },
  { id: 'scrambler', title: 'Scrambler', instruction: 'Collect the purple egg and watch all brick attributes shuffle as the level fades out and back in. Brick sizes and merged shapes stay unchanged.' },
  { id: 'ditto-stamp', title: 'Ditto Stamp', instruction: 'Collect the stamp and land on one brick to copy its properties. Land on another to apply them; the destination keeps its shape.' },
  { id: 'paintbrush', title: 'Paintbrushes', instruction: 'Collect the green brush, then touch a different brick. It changes that brick to a ready Normal brick; red paints Fast and blue paints Slow.' },
  { id: 'keys', title: 'Keys, chests & Cat Blocks', instruction: 'Collect the key, then touch the chest to spend it and collect the Cat Block. Campaign Cat Blocks are kept only after a win.' },
  { id: 'anvil', title: 'Anvil', instruction: 'Choose a weapon, then collect the anvil. Your partially used weapon returns to its full strike count, shot count or full axe timer. Anvils do nothing when unarmed.' },
  { id: 'rope-dart', title: 'Rope Dart', instruction: 'While resting, select the outlined brick to fire the Silver Rope Dart through both robots. Koshi waits for the dart to stop, then follows the rope and collects it. One click spends one shot, even when it hits multiple enemies.' },
  { id: 'item-case', title: 'Item Case', instruction: 'Aim at the outlined brick to collect a sword, then strike the glass case automatically. Watch the glass chunks fade and collect the key released from inside.' },
  { id: 'robo-cat-lady', title: 'Robo Cat Lady', instruction: 'Collect a sword and intercept Robo Cat Lady. When the red star appears at the end of her laser, Koshi steers toward it.' },
  { id: 'robo-star', title: 'Robo Star', instruction: 'Collect a sword and strike Robo Star while it floats. When it implodes, its pull bends your path until you touch the black hole or five seconds pass.' },
  { id: 'mitt', title: 'Mitt', instruction: 'Aim at the outlined brick to collect the red mitt and catch the soccer ball. Once Koshi reaches the brick, click anywhere on the board to throw the ball.' },
];

class Tutorial {
  constructor() {
    this.completed = new Set();
    this.sword = 'silver';
    this.index = 0;
  }
  get lesson() { return LESSONS[this.index]; }
  select(index, options = {}) {
    if (!Number.isInteger(index) || !LESSONS[index]) throw new RangeError(`Unknown tutorial step: ${index}`);
    this.index = index;
    this.actions = 0;
    this.lastBrick = undefined;
    this.redirected = false;
    this.held = false;
    this.paused = false;
    this.previewSeen = false;
    this.rideSeen = false;
    this.bubbleSeen = false;
    this.circleRestSeen = false;
    this.obstructionSeen = false;
    this.stampCaptured = false;
    this.currentComplete = false;
    if (this.lesson.id === 'tom-frog') {
      const game = new Game(Math.random, { ...options, customLevel: {
        version: 1, id: 'Tom the Frog practice', bossLevel: true, duration: 60,
        goal: 0, heartCost: null, brickSet: 1,
        events: [{ time: 0, kind: 'enemy', type: 'tom-frog', x: .5, y: .5 }],
      }, customCoordinateOrientation: 'viewport' });
      this.target = game.bricks.find(brick => brickRegions(game.bricks, game.width, game.height).get(brick.id).edge === 'right');
      this.origin = { x: game.cat.x, y: game.cat.y };
      game.start();
      this.game = game;
      return game;
    }
    if (this.lesson.id === 'boss') {
      const bossLevels = LEVELS.some(level => level.bossLevel) ? LEVELS : [engine.LEVEL_DATA['Tom the Toaster']];
      const game = new Game(() => .5, { ...options, levels: bossLevels, level: bossLevels.findIndex(level => level.bossLevel) });
      game.level = { ...game.level, cutscene: undefined };
      this.target = game.bricks.find(brick => brick.boost && brickRegions(game.bricks, game.width, game.height).get(brick.id).edge === 'right');
      this.origin = { x: game.cat.x, y: game.cat.y };
      game.start();
      this.game = game;
      return game;
    }
    const level = { version: 1, id: `Practice ${index + 1}`, duration: 3600, goal: 1000, heartCost: 10, brickSet: 1, events: [],
      ...(this.lesson.id === 'boom-time' ? { activationLimit: 2 } : {}) };
    const game = new Game(() => .5, { ...options, customLevel: level, customCoordinateOrientation: 'viewport' });
    // Only the objectives lesson uses normal victory rules.
    game.level.duration = Infinity;
    game.level.goal = this.lesson.id === 'objectives' ? 1 : Infinity;
    if (this.lesson.id === 'objectives') game.level.killGoal = 1;
    const regions = brickRegions(game.bricks, game.width, game.height);
    this.target = game.bricks.filter(brick => regions.get(brick.id).edge === 'right')
      .sort((a, b) => Math.abs(a.y + a.h / 2 - game.height / 2) - Math.abs(b.y + b.h / 2 - game.height / 2))[0];
    if (this.lesson.id === 'larger') {
      const targetId = this.target.id, region = regions.get(targetId);
      const neighbor = game.bricks.find(brick => {
        const other = regions.get(brick.id);
        return other.edge === region.edge && other.start === region.end;
      });
      game.level.brickGroups = [{ owner: targetId, members: [targetId, neighbor.id] }];
      game.reset();
      this.target = game.bricks[targetId];
    }
    this.target.kind = 'fast';
    game.cat.y = this.target.y + this.target.h / 2;
    const start = { x: game.cat.x, y: game.cat.y };
    this.origin = start;
    const along = fraction => ({ x: start.x + (this.target.x - game.cat.radius - start.x) * fraction, y: start.y });
    const addFood = (fraction, value = 'S') => {
      game.food.push({ ...along(fraction), id: game.foodId++, type: value, born: 0, expires: 3600, lifetime: 3600 });
    };
    const addSword = () => {
      if (WEAPONS[this.sword].ropeDart) {
        game.weapon = { type: this.sword, uses: WEAPONS[this.sword].uses, expires: Infinity };
      } else game.weapons.push({ ...along(.22), type: this.sword });
    };
    const id = this.lesson.id;
    if (id === 'robo-love-bug') {
      this.target.barrier = true;
      const bounds = game.bounds(), y = this.target.y + this.target.h / 2;
      const offset = Math.min(80, (y - bounds.top) / 2, (bounds.bottom - y) / 2);
      for (const side of [-1, 1]) {
        const enemy = game.createCustomSpawn({ kind: 'enemy', type: id, x: .7,
          y: (y + side * offset - bounds.top) / (bounds.bottom - bounds.top) })[0];
        enemy.phase = Math.PI;
        game.robots.push(enemy);
      }
    }
    if (id === 'soccer') {
      const goal = game.bricks.filter(brick => regions.get(brick.id).edge === 'right' && brick.id !== this.target.id)
        .sort((a, b) => Math.abs(a.y + a.h / 2 - start.y) - Math.abs(b.y + b.h / 2 - start.y))[0];
      goal.kind = 'goal';
      game.cat.x = goal.x - 200;
      const difference = goal.y + goal.h / 2 - game.cat.y;
      const reach = game.cat.radius + 16;
      let low = 0, high = reach - .01;
      for (let i = 0; i < 40; i++) {
        const offset = (low + high) / 2;
        if (offset / Math.sqrt(reach * reach - offset * offset) < (Math.abs(difference) - offset) / 110) low = offset;
        else high = offset;
      }
      game.soccerBalls.push(game.createSoccerBall({ x: goal.x - 110, y: game.cat.y + Math.sign(difference) * (low + high) / 2 }));
      this.origin = { x: game.cat.x, y: game.cat.y };
      game.level.goal = 0; game.level.goalsGoal = 1;
    }
    if (id === 'food') for (const fraction of [.25, .5, .75]) addFood(fraction);
    if (id === 'crumbler') { this.target.crumbler = 2; this.target.usesLeft = 2; }
    if (id === 'warped') this.target.warped = 8;
    if (id === 'warped-crumbler') {
      this.target.warped = 8;
      this.target.crumbler = 1;
      this.target.usesLeft = 1;
    }
    if (id === 'chisel') {
      this.target.warped = 10;
      game.absorbNeighbor(this.target);
      this.target.warped = null;
    }
    if (id.startsWith('slime-')) { this.target.slimed = true; this.target.slimeColor = id.slice(6); }
    if (id === 'springs') this.target.springs = true;
    if (id === 'spikes') { this.target.spikes = true; addSword(); }
    if (id === 'conveyor') this.target.conveyor = true;
    if (id === 'cinder') {
      this.target.kind = 'cinder';
      game.cat.x = this.target.x - game.cat.radius;
      this.origin = { x: game.cat.x, y: game.cat.y };
      this.target = game.bricks.filter(brick => regions.get(brick.id).edge === 'left')
        .sort((a, b) => Math.abs(a.y + a.h / 2 - start.y) - Math.abs(b.y + b.h / 2 - start.y))[0];
      this.target.kind = 'fast';
    }
    if (id === 'portal') {
      this.target.portal = 'purple';
      const partner = game.bricks.filter(brick => regions.get(brick.id).edge === 'left')
        .sort((a, b) => Math.abs(a.y + a.h / 2 - start.y) - Math.abs(b.y + b.h / 2 - start.y))[0];
      partner.portal = 'purple';
    }
    if (id === 'toggle') { this.target.toggle = 1; this.target.toggleRemaining = 1; }
    if (id === 'spawner') this.target.spawner = { kind: 'heart', type: 'heart' };
    if (id === 'battery') this.target.spawner = { kind: 'item', type: 'stopwatch' };
    if (id === 'battery') this.target.spawned = true;
    if (id === 'turret') this.target.turret = 'laser';
    if (id === 'hazard') this.target.hazard = { type: 'flame' };
    if (id === 'barrier') this.target.barrier = true;
    if (id === 'bumper') game.bumpers.push(game.createCustomSpawn({
      kind: 'object', type: 'bumper-red', x: (along(.52).x - game.bounds().left) / (game.bounds().right - game.bounds().left),
      y: (along(.52).y - game.bounds().top) / (game.bounds().bottom - game.bounds().top),
    })[0]);
    if (id === 'bubble') game.bubbles.push(game.createCustomSpawn({
      kind: 'object', type: 'bubble-blue', x: (along(.52).x - game.bounds().left) / (game.bounds().right - game.bounds().left),
      y: (along(.52).y - game.bounds().top) / (game.bounds().bottom - game.bounds().top),
    })[0]);
    if (id === 'cat-circle') game.catCircles.push(game.createCatCircle(along(.52), 'cat-circle'));
    if (id === 'item-case') {
      addSword();
      game.itemCases.push(game.createItemCase(along(.7), { containsItem: 'key' }));
    }
    if (id === 'obstruction') game.obstructions.push(game.createCustomSpawn({
      kind: 'object', type: 'obstruction-circle', x: (along(.58).x - game.bounds().left) / (game.bounds().right - game.bounds().left),
      y: (along(.58).y - game.bounds().top) / (game.bounds().bottom - game.bounds().top),
    })[0]);
    if (id === 'boost') {
      this.target.boost = true;
      game.cat.x = this.target.x - game.cat.radius;
      game.robots.push({ ...along(.5), type: 'mouse', radius: 19, phase: 0, age: 4.5, touching: false });
    }
    if (['mouse', 'wheel', 'goalie', 'striker', 'robo-snail', 'robo-fly', 'robo-trash-bin', 'robo-moon', 'robo-sharpshooter', 'robo-cat-lady', 'robo-crab', 'robo-cow', 'robo-unicorn', 'robo-koshi',
      'ram', 'bucket', 'ball', 'jackolantern', 'snake', 'objectives', 'robo-star'].includes(id)) {
      addSword();
      if (['wheel', 'snake', 'robo-cow'].includes(id)) {
        const bounds = game.bounds();
        const type = id;
        const cowMeetingTime = (bounds.right - start.x) / SPEED;
        const enemyY = id === 'robo-cow' ? start.y - COW_SPEED * cowMeetingTime : start.y;
        const enemy = game.createCustomSpawn({ kind: 'enemy', type, x: 1,
          y: (enemyY - bounds.top) / (bounds.bottom - bounds.top) })[0];
        if (id !== 'robo-cow') {
          // Start upstream so the moving perimeter enemy meets the launch path near arrival.
          enemy.distance -= 95 * (bounds.right - start.x) / SPEED;
          game.placeWheel(enemy);
        }
        game.robots.push(enemy);
      } else if (id === 'goalie' || id === 'striker') {
        const goal = game.bricks.find(brick => regions.get(brick.id).edge === 'left' && brick.absorbedBy === null);
        goal.kind = 'goal';
        if (id === 'striker') goal.goalTeam = 'koshi';
        game.brickRevision++;
        const bounds = game.bounds();
        const enemy = game.createCustomSpawn({ kind: 'enemy', type: id,
          x: (along(.8).x - bounds.left) / (bounds.right - bounds.left),
          y: (along(.8).y - bounds.top) / (bounds.bottom - bounds.top) })[0];
        game.robots.push(enemy);
        const ball = along(id === 'goalie' ? .45 : .8);
        if (id === 'striker') ball.y = Math.max(bounds.top + 16, ball.y - 100);
        game.soccerBalls.push(game.createSoccerBall(ball));
      } else if (id === 'ram') {
        const enemy = game.createCustomSpawn({ kind: 'enemy', type: 'ram', x: .72, y: .5 })[0];
        game.robots.push(enemy);
      } else if (id === 'bucket') {
        const enemy = { ...along(.8), type: 'bucket', radius: 19, phase: 0, age: 0, touching: false };
        game.initializeBucket(enemy);
        game.robots.push(enemy);
      } else if (id === 'ball') {
        game.robots.push({ ...along(.8), type: 'ball', radius: 19, phase: Math.PI,
          age: 0, touching: false });
      } else if (id === 'jackolantern') {
        const enemy = { ...along(.8), type: 'jackolantern', radius: 19, phase: Math.PI,
          age: 0, touching: false };
        game.initializeJackolantern(enemy); game.robots.push(enemy);
      } else if (id === 'mouse' || id === 'objectives') {
        game.robots.push({ ...along(.8), type: 'mouse', radius: 19, phase: 0, age: 4.5, touching: false });
      } else {
        const bounds = game.bounds(), point = along(.8);
        const enemy = game.createCustomSpawn({ kind: 'enemy', type: id,
          x: (point.x - bounds.left) / (bounds.right - bounds.left),
          y: (point.y - bounds.top) / (bounds.bottom - bounds.top) })[0];
        if (id === 'robo-crab') {
          enemy.crabAxis = 'x';
          enemy.phase = Math.PI;
        }
        game.robots.push(enemy);
      }
    }
    const addItem = (type, fraction = .2) => game.items.push(game.createCollectible(0, type, null, along(fraction)));
    if (id === 'cookie') {
      addItem('smiley-cookie');
      for (const fraction of [.45, .65, .85]) addFood(fraction);
    }
    if (id === 'stopwatch') addItem('stopwatch');
    if (id === 'boom-time') addItem('boom-time-blue');
    if (id === 'battery') addItem('battery');
    if (id === 'anvil') {
      const weapon = WEAPONS[this.sword];
      game.weapon = { type: this.sword, uses: weapon.uses ? 1 : undefined,
        expires: weapon.seconds ? game.elapsed + 2 : Infinity };
      addItem('anvil', .5);
    }
    if (id === 'rope-dart') {
      game.weapon = { type: 'rope-dart-silver', uses: WEAPONS['rope-dart-silver'].uses, expires: Infinity };
      for (const fraction of [.45, .8]) {
        game.robots.push({ ...along(fraction), type: 'mouse', radius: 19, phase: 0, age: 4.5, touching: false });
      }
      game.enemiesSleepUntil = Infinity;
    }
    if (id === 'cat-shield') {
      addItem('cat-shield-blue');
      game.robots.push({ ...along(.8), type: 'mouse', radius: 19, phase: 0, age: 4.5, touching: false });
    }
    if (id === 'music-box' || id === 'spooky-mask') addItem(id);
    if (id === 'kitty-cape') addItem(id);
    if (id === 'surf-board') {
      addItem('surf-board-red', .25);
      const left = along(.5).x, right = along(.8).x;
      const nodes = [{ x: left, y: start.y - 45 }, { x: right, y: start.y - 45 },
        { x: right, y: start.y + 45 }, { x: left, y: start.y + 45 }];
      game.terrains.push({ id: 'surf-water', type: 'water', path: { nodes } });
    }
    if (id === 'ice-skate') {
      addItem('ice-skate-red', .25);
      const left = start.x - 30, right = along(.95).x;
      const nodes = [{ x: left, y: start.y - 60 }, { x: right, y: start.y - 60 },
        { x: right, y: start.y + 60 }, { x: left, y: start.y + 60 }];
      game.terrains.push({ id: 'skate-ice', type: 'ice', path: { nodes } });
    }
    if (id === 'robo-octopus-red' || id === 'robo-octopus-blue') {
      addSword();
      addItem('surf-board-blue', .32);
      const left = along(.45).x, right = along(.95).x;
      const nodes = [{ x: left, y: start.y - 55 }, { x: right, y: start.y - 55 },
        { x: right, y: start.y + 55 }, { x: left, y: start.y + 55 }];
      game.terrains.push({ id: 'octopus-water', type: 'water', path: { nodes } });
      const bounds = game.bounds(), point = along(.8);
      const enemy = game.createCustomSpawn({ kind: 'enemy', type: id,
        x: (point.x - bounds.left) / (bounds.right - bounds.left),
        y: (point.y - bounds.top) / (bounds.bottom - bounds.top) })[0];
      // Keep it surfaced long enough to practice the strike.
      enemy.octopusState = 'pause';
      enemy.octopusTime = -10;
      game.robots.push(enemy);
    }
    if (id === 'magic-sunglasses') {
      game.items.push(game.createCollectible(0, id, null, { x: game.cat.x - 50, y: game.cat.y }));
    }
    if (id === 'eggplant') { game.score = 10; addItem('eggplant'); }
    if (id === 'saw-blade' || id === 'ditto-stamp') addItem(id);
    if (id === 'chisel') addItem(id, .45);
    if (id === 'scrambler') addItem(id);
    if (id === 'paintbrush') addItem('paint-wide-green');
    if (id === 'mitt') {
      addItem('mitt-red', .25);
      game.soccerBalls.push(game.createSoccerBall(along(.75)));
    }
    if (id === 'keys') {
      addItem('key');
      const chest = game.createCollectible(0, 'treasure-chest', null, along(.8));
      chest.keysRequired = 1;
      game.items.push(chest);
    }
    if (['music-box', 'spooky-mask'].includes(id)) {
      game.robots.push({ ...along(.8), type: 'mouse', radius: 19, phase: 0, age: 4.5, touching: false });
    }
    if (id === 'objectives') addFood(.55);
    if (id === 'robo-unicorn') addFood(.55);
    if (id === 'healing') {
      game.hearts = 2; game.score = 9; addFood(.55);
      const bounds = game.bounds();
      game.random = () => (start.y - bounds.top) / (bounds.bottom - bounds.top);
    }
    if (id === 'warnings') {
      const bounds = game.bounds(), food = along(.6);
      game.customEvents = [
        { time: 3, kind: 'food', type: 'S', x: (food.x - bounds.left) / (bounds.right - bounds.left), y: (food.y - bounds.top) / (bounds.bottom - bounds.top), lifetime: 3600 },
        { time: 3, kind: 'weapon', type: 'gold', x: .25, y: .25 },
        { time: 3, kind: 'enemy', type: 'mouse', x: .75, y: .25 },
      ];
    }
    game.brickRevision++;
    game.start();
    if (id === 'magic-sunglasses') this.target.readyAt = 8;
    this.game = game;
    return game;
  }
  steer(id, x, y) {
    const moving = Boolean(this.game.cat.vx || this.game.cat.vy);
    const previous = this.lastBrick;
    const accepted = this.game.steer(id, x, y);
    if (accepted) {
      this.actions++;
      this.lastBrick = id;
      if (moving && previous !== undefined && id !== previous) this.redirected = true;
    }
    return accepted;
  }
  observe() {
    const game = this.game, id = this.lesson.id;
    if (game.state === 'paused') this.paused = true;
    if (game.stuckUntil > game.elapsed + 1e-9) this.held = true;
    if (game.spawnCues.length) this.previewSeen = true;
    if (game.conveyorRide?.id === this.target.id) this.rideSeen = true;
    if (game.bubbleTrap) this.bubbleSeen = true;
    if (game.catCircleTrap || game.catCircleIgnore) this.circleRestSeen = true;
    if (game.obstructions.some(obstruction =>
      Math.hypot(game.cat.x - obstruction.x, game.cat.y - obstruction.y) <= game.cat.radius + obstruction.radius + .05)) {
      this.obstructionSeen = true;
    }
    if (game.dittoStamp && game.dittoSource) this.stampCaptured = true;
    const success = {
      aim: this.actions > 0 && !game.cat.vx && !game.cat.vy && Math.hypot(game.cat.x - this.origin.x, game.cat.y - this.origin.y) > 10,
      redirect: this.redirected,
      food: game.score >= 3,
      cooldown: this.target.readyAt > 0 && game.elapsed >= this.target.readyAt - 1e-9,
      crumbler: this.target.usesLeft === 0,
      warped: game.bricks.some(brick => brick.absorbedBy === this.target.id),
      springs: this.target.hitAt !== null,
      mouse: game.enemies >= 1,
      wheel: game.enemies >= 1,
      goalie: game.enemies >= 1,
      striker: game.enemies >= 1,
      'robo-snail': game.enemies >= 1 && game.snailStreamUntil > game.elapsed,
      'robo-fly': game.enemies >= 1,
      'robo-trash-bin': game.enemies >= 1,
      'robo-moon': game.enemies >= 1,
      'robo-star': game.enemies >= 1,
      'robo-sharpshooter': game.enemies >= 1,
      'robo-cat-lady': game.enemies >= 1,
      'robo-crab': game.enemies >= 1,
      'robo-octopus-red': game.enemies >= 1,
      'robo-octopus-blue': game.enemies >= 1,
      'robo-love-bug': game.enemies >= 2,
      'robo-cow': game.enemies >= 1,
      'robo-unicorn': game.enemies >= 1,
      'robo-koshi': game.enemies >= 1,
      boss: game.bossDefeated && game.state === 'won',
      'tom-frog': game.bossDefeated && game.state === 'won',
      ram: game.enemies >= 1,
      bucket: game.enemies >= 1,
      ball: game.enemies >= 1,
      jackolantern: game.enemies >= 1,
      snake: game.enemies >= 1,
      soccer: game.goals >= 1,
      'item-case': game.keys >= 1 && game.itemCases.length === 0,
      'cat-circle': this.circleRestSeen && this.actions > 1 && game.catCircleTrap === null && game.catCircleIgnore === null,
      healing: game.hearts === 3 && game.score >= 10,
      warnings: this.previewSeen && game.score > 0,
      pause: this.paused && game.state === 'playing',
      objectives: game.state === 'won',
      portal: game.portalTrips > 0,
      toggle: this.target.toggleRemaining === 0,
      spawner: this.target.spawned,
      turret: game.turretEffects.length > 0 || game.turretProjectiles.length > 0,
      hazard: game.tookDamage && this.actions >= 2 && this.lastBrick !== this.target.id,
      boost: game.enemies >= 1 && this.actions > 0,
      barrier: game.barriers.some(fence => fence.id === this.target.id && fence.length > 20),
      spikes: game.hearts === 2 && this.actions > 0 && !game.cat.vx && !game.cat.vy,
      conveyor: this.rideSeen && this.actions >= 2 && this.lastBrick !== this.target.id,
      cinder: this.actions > 0 && !game.cat.vx && !game.cat.vy && Math.hypot(game.cat.x - this.origin.x, game.cat.y - this.origin.y) > 10,
      larger: this.target.readyAt > 0 && !game.cat.vx && !game.cat.vy,
      'warped-crumbler': this.target.usesLeft === 0 && game.bricks.some(brick => brick.absorbedBy === this.target.id),
      bumper: game.bumpers.some(bumper => bumper.hitAt > 0),
      bubble: this.bubbleSeen && game.bubbleTrap === null && this.actions > 0,
      obstruction: this.obstructionSeen && this.actions > 1 && this.lastBrick !== this.target.id,
      cookie: game.score >= 3 && !game.items.some(item => item.type === 'smiley-cookie'),
      stopwatch: game.timeBonus >= 10,
      'boom-time': game.activationsRemaining > 2,
      battery: game.batteries === 0 && this.target.spawned && game.items.some(item => item.type === 'stopwatch'),
      anvil: game.pickups.some(pickup => pickup.type === 'anvil') && game.weapon
        && (WEAPONS[game.weapon.type].seconds
          ? game.weapon.expires - game.elapsed > WEAPONS[game.weapon.type].seconds - 1
          : game.weapon.uses === WEAPONS[game.weapon.type].uses),
      'rope-dart': game.enemies >= 2 && !game.ropeDart && this.actions > 0,
      'cat-shield': game.catShield === 'green' && game.hearts === 3 && game.tookDamage,
      'music-box': game.musicStreamUntil > game.elapsed,
      'spooky-mask': game.maskActive && game.robots.some(enemy => enemy.afraid),
      'kitty-cape': game.capeActive,
      'surf-board': game.surfBoardActive && game.terrainAt(game.cat.x, game.cat.y)?.type === 'water'
        && !game.tookDamage,
      'ice-skate': game.iceSkateActive && game.moves > 1
        && game.terrainAt(game.cat.x, game.cat.y)?.type === 'ice',
      'magic-sunglasses': game.sunglassesActive && this.actions > 1 && this.lastBrick === this.target.id,
      eggplant: game.score === 0,
      'saw-blade': this.target.kind === 'cinder',
      chisel: !game.chisel && game.brickSplits.length > 0,
      scrambler: game.scrambleCount > 0,
      'ditto-stamp': this.stampCaptured && this.actions > 1 && !game.dittoStamp && game.dittoSource === null,
      paintbrush: this.target.kind === 'normal',
      mitt: game.mittDrops.length > 0,
      keys: game.catBlockCollected && game.catBlockEvents.includes('chest'),
    }[id] ?? (id.startsWith('slime-') && this.held && game.stuckUntil === 0);
    if (success) { this.completed.add(id); this.currentComplete = true; }
    return this.currentComplete;
  }
}

const api = { GUIDE, LESSONS, Tutorial };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else globalThis.KoshiLearning = api;
})();
