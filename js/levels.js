/* ==========================================================================
   G0233 - CLOCK ROOM
   Four Playable Horror-Puzzle Levels & Lore Definitions
   ========================================================================== */

(function (global) {
  'use strict';

  const LEVELS = [
    {
      id: 1,
      code: 'LEVEL 01',
      title: 'The Stopped Pendulum',
      roomName: 'The Abandoned Entry Hall',
      subtitle: 'Restore the frozen hour to unlatch the oak door.',
      introText:
        'You wake on cold floorboards. Dust hangs thick in the moonlight. Across the hall, a towering grandfather clock stands silent—yet something in the hallway behind you just breathed.',
      threatName: 'The Hallway Shadow',
      threatRate: 0.85, // % per second (Easy & fair ~117s)
      wrongPenalty: 12,
      solveRelief: 0,
      initialClock: { hour: 12, minute: 0 },
      stages: [
        {
          label: 'Unlatch the Entry Door',
          targetHour: 3,
          targetMinute: 15,
          hint: 'Combine the Roman numeral behind the crooked portrait (III) with the quarter-past minute on the pocket watch (15). Set the clock to 03:15.'
        }
      ],
      theme: {
        wallTop: '#161414',
        wallBottom: '#231a15',
        floorColor: '#17100c',
        accentGlow: 'rgba(200, 155, 60, 0.25)',
        hasMirror: false,
        hasGears: false,
        hasPainting: true,
        hasBookshelf: false
      },
      hotspots: [
        {
          id: 'l1_portrait',
          label: 'Crooked Portrait',
          x: 0.22,
          y: 0.36,
          w: 0.14,
          h: 0.22,
          clueTitle: 'Scratched Plaster (Portrait)',
          clueSummary: 'Behind the tilted frame, deep claw-marks form the Roman numeral: "HOUR: III".',
          detail:
            'The painted eyes seem to follow your lantern. Tilting the frame aside reveals scratches in the plaster: "HOUR: III".'
        },
        {
          id: 'l1_table',
          label: 'Dusty Side Table',
          x: 0.23,
          y: 0.68,
          w: 0.18,
          h: 0.16,
          clueTitle: 'Torn Diary Page (Table)',
          clueSummary: '"The pendulum stopped a quarter past the hour when the footsteps began."',
          detail:
            'A yellowed diary lies open beside a melted candle: "The pendulum stopped a quarter past the hour, right when the footsteps began."'
        },
        {
          id: 'l1_watch',
          label: 'Broken Pocket Watch',
          x: 0.48,
          y: 0.72,
          w: 0.12,
          h: 0.12,
          clueTitle: 'Shattered Watch (Floorboard)',
          clueSummary: 'The minute hand is jammed pointing straight right at 3 (15 minutes).',
          detail:
            'Between the floorboards glints a cracked brass pocket watch. Its long minute hand is frozen pointing straight east at 15 minutes.'
        }
      ],
      whispers: [
        { at: 30, text: 'A floorboard groans softly behind you...' },
        { at: 60, text: 'Cold air brushes your neck. Something is stepping closer.' },
        { at: 85, text: 'Heavy breathing echoes right behind the clock!' }
      ],
      escapeMessage:
        'A heavy brass bolt slides open! You slip through the oak door just as a pale shadow lunges into the hall behind you.'
    },
    {
      id: 2,
      code: 'LEVEL 02',
      title: 'The Mirror Reflection',
      roomName: 'The Dust-Choked Parlor',
      subtitle: 'Read what lies backward in the cracked glass.',
      introText:
        'The parlor door slams shut on its own. Across the room, a silvered mirror catches your lantern beam—reflecting a clock face that does not match the one beside you.',
      threatName: 'The Whispering Silhouette',
      threatRate: 0.95,
      wrongPenalty: 13,
      solveRelief: 0,
      initialClock: { hour: 6, minute: 0 },
      stages: [
        {
          label: 'Break the Mirror Seal',
          targetHour: 8,
          targetMinute: 40,
          hint: 'Flip 3:20 across the 12–6 mirror axis (11:60 minus 3:20 = 8:40). Set the clock to 08:40.'
        }
      ],
      theme: {
        wallTop: '#131518',
        wallBottom: '#1e1918',
        floorColor: '#130e0c',
        accentGlow: 'rgba(140, 168, 190, 0.22)',
        hasMirror: true,
        hasGears: false,
        hasPainting: false,
        hasBookshelf: true
      },
      hotspots: [
        {
          id: 'l2_mirror',
          label: 'Cracked Wall Mirror',
          x: 0.25,
          y: 0.37,
          w: 0.16,
          h: 0.26,
          clueTitle: 'Mirrored Dial (Wall Mirror)',
          clueSummary: 'In the reflection, hands point to 3:20. "Reverse across 12–6 to find the truth."',
          detail:
            'Frost forms on the mirror, revealing a ghostly clock showing 3:20. Etched across the glass: "The mirror lies backward—flip across 12 and 6."'
        },
        {
          id: 'l2_desk',
          label: 'Parlor Desk Letter',
          x: 0.50,
          y: 0.67,
          w: 0.17,
          h: 0.15,
          clueTitle: 'Clockmaker Formula (Desk)',
          clueSummary: '"True Time = 11:60 minus Mirrored Time (3:20)."',
          detail:
            'Ink-stained paper rests on the parlor desk: "Never trust the silver glass. Subtract its 3:20 from 11:60 to uncover the real hour."'
        },
        {
          id: 'l2_bookshelf',
          label: 'Antique Bookshelf',
          x: 0.66,
          y: 0.42,
          w: 0.15,
          h: 0.28,
          clueTitle: 'Carved Spine Note (Shelf)',
          clueSummary: '"Eight bells shall ring, forty steps before the ninth hour."',
          detail:
            'A hollowed leather tome hides a final warning: "Eight bells shall ring, forty steps before the ninth hour."'
        }
      ],
      whispers: [
        { at: 30, text: 'Something flickers in the edge of the mirror...' },
        { at: 60, text: 'Nails scrape slowly along the parlor wallpaper.' },
        { at: 85, text: 'The mirror cracks further—it is right behind your shoulder!' }
      ],
      escapeMessage:
        'The iron parlor latch snaps free! You wrench the door open as the mirror shatters behind you.'
    },
    {
      id: 3,
      code: 'LEVEL 03',
      title: 'The Three Bells of Midnight',
      roomName: "The Clockmaker's Study",
      subtitle: 'Unlock all three brass seals in exact sequence.',
      introText:
        'You enter a cramped study lined with ticking pendulums and red-inked calendars. Three heavy brass bolts guard the vault door ahead—and the footsteps have followed you inside.',
      threatName: 'The Stalking Keeper',
      threatRate: 0.92,
      wrongPenalty: 11,
      solveRelief: 14,
      initialClock: { hour: 12, minute: 0 },
      stages: [
        {
          label: 'Seal I — The First Bell',
          targetHour: 1,
          targetMinute: 30,
          hint: 'Seal I is "The Witching Half-Hour" circled on the calendar: 01:30.'
        },
        {
          label: 'Seal II — The Second Bell',
          targetHour: 6,
          targetMinute: 45,
          hint: 'Seal II is "A Quarter Before Seven" from the ledger: 06:45.'
        },
        {
          label: 'Seal III — The Third Bell',
          targetHour: 11,
          targetMinute: 5,
          hint: 'Seal III is engraved inside the music box: "Five past eleven" — 11:05.'
        }
      ],
      theme: {
        wallTop: '#161112',
        wallBottom: '#261814',
        floorColor: '#150d0a',
        accentGlow: 'rgba(184, 29, 36, 0.22)',
        hasMirror: false,
        hasGears: false,
        hasPainting: true,
        hasBookshelf: true
      },
      hotspots: [
        {
          id: 'l3_ledger',
          label: "Clockmaker's Ledger",
          x: 0.48,
          y: 0.68,
          w: 0.17,
          h: 0.14,
          clueTitle: 'Vault Sequence (Ledger)',
          clueSummary: 'Order: (I) Witching Half-Hour (1:30), (II) Quarter Before Seven (6:45), (III) Music Box.',
          detail:
            'The ledger reads: "Three bells unbar the study vault. I: The Witching Half-Hour. II: A Quarter Before Seven. III: Listen to the Music Box."'
        },
        {
          id: 'l3_calendar',
          label: 'Blood-Stained Calendar',
          x: 0.24,
          y: 0.36,
          w: 0.14,
          h: 0.20,
          clueTitle: 'Marked Times (Calendar)',
          clueSummary: 'Red ink circles: "I → 01:30" and "II → 06:45".',
          detail:
            'Torn calendar pages hang on rusted nails. Two times are circled in dried crimson: "I: 1:30" and "II: 6:45".'
        },
        {
          id: 'l3_musicbox',
          label: 'Broken Music Box',
          x: 0.65,
          y: 0.44,
          w: 0.14,
          h: 0.22,
          clueTitle: 'Final Seal (Music Box)',
          clueSummary: 'Engraved brass plate: "Seal III — Five minutes past the eleventh hour (11:05)."',
          detail:
            'Inside the halted music box, a brass plaque gleams: "III — Five minutes past the eleventh hour (11:05) breaks the final seal."'
        }
      ],
      whispers: [
        { at: 30, text: 'A pendulum swings violently inside the dark corner.' },
        { at: 60, text: 'Cold fingers tap against the study bookshelf.' },
        { at: 85, text: 'Every clock in the room turns toward you at once!' }
      ],
      escapeMessage:
        'All three brass seals retract with a thunderous clank! You dive into the stairwell leading up to the tower.'
    },
    {
      id: 4,
      code: 'LEVEL 04',
      title: 'The Final Escape',
      roomName: 'The Inner Clockwork Sanctum',
      subtitle: 'Halt the cursed gears and strike Midnight to escape.',
      introText:
        'Giant iron gears groan overhead under crimson moonlight. Beyond the barred iron gate lies the night air—and freedom. Solve the final two alignments before the Keeper claims this room forever.',
      threatName: 'The Keeper of Hours',
      threatRate: 1.05,
      wrongPenalty: 12,
      solveRelief: 16,
      initialClock: { hour: 7, minute: 25 },
      stages: [
        {
          label: 'Phase I — Halt the Cursed Gears',
          targetHour: 4,
          targetMinute: 50,
          hint: 'The Sanctum Blueprint states: "Ten minutes before five (04:50) halts the outer gears."'
        },
        {
          label: 'Phase II — Strike Midnight & Escape',
          targetHour: 12,
          targetMinute: 0,
          hint: 'Unite both golden hands at the crown (12:00) to throw open the Final Escape Gate!'
        }
      ],
      theme: {
        wallTop: '#140b0d',
        wallBottom: '#211112',
        floorColor: '#110909',
        accentGlow: 'rgba(184, 29, 36, 0.34)',
        hasMirror: false,
        hasGears: true,
        hasPainting: false,
        hasBookshelf: false
      },
      hotspots: [
        {
          id: 'l4_blueprint',
          label: 'Sanctum Blueprint',
          x: 0.47,
          y: 0.69,
          w: 0.18,
          h: 0.14,
          clueTitle: 'Gear Halt Alignment (Blueprint)',
          clueSummary: 'Phase I: Set the cursed clock to ten minutes before five (04:50).',
          detail:
            'A torn architectural blueprint shows the outer gear lock: "Phase I — Ten minutes before five (04:50) disengages the iron teeth."'
        },
        {
          id: 'l4_rune',
          label: 'Carved Stone Pillar',
          x: 0.23,
          y: 0.38,
          w: 0.14,
          h: 0.26,
          clueTitle: 'Crown Prophecy (Stone Pillar)',
          clueSummary: 'Phase II: "Unite both golden hands at the XII crown (12:00)."',
          detail:
            'Deeply chiseled into the stone pillar: "Phase II — When both hands unite at the XII crown (12:00), the outer gate opens."'
        },
        {
          id: 'l4_gate',
          label: 'Barred Escape Gate',
          x: 0.85,
          y: 0.47,
          w: 0.15,
          h: 0.50,
          clueTitle: 'Iron Escape Gate',
          clueSummary: 'Two locks hold the gate: Phase I (04:50) then Phase II (12:00).',
          detail:
            'Through the iron bars you see cool midnight mist outside. First halt the gears (04:50), then strike 12:00 to escape!'
        }
      ],
      whispers: [
        { at: 30, text: 'Red shadows seep through the turning clockwork gears...' },
        { at: 60, text: 'The Keeper whispers your name from the rafters!' },
        { at: 85, text: 'Glowing eyes pierce the fog—hurry, strike the final hour!' }
      ],
      escapeMessage:
        'Midnight tolls across the valley! The iron gate bursts outward, and you sprint into the cool night air as the Clock Room collapses into silence behind you.'
    }
  ];

  global.ClockRoomLevels = LEVELS;
})(window);
