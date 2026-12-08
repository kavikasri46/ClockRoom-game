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
        'You wake on cold floorboards. Dust hangs thick in the moonlight. Across the hall, a towering grandfather clock stands silentâ€”yet something in the hallway behind you just breathed.',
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
        'The parlor door slams shut on its own. Across the room, a silvered mirror catches your lantern beamâ€”reflecting a clock face that does not match the one beside you.',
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
          hint: 'Flip 3:20 across the 12â€“6 mirror axis (11:60 minus 3:20 = 8:40). Set the clock to 08:40.'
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
          clueSummary: 'In the reflection, hands point to 3:20. "Reverse across 12â€“6 to find the truth."',
          detail:
            'Frost forms on the mirror, revealing a ghostly clock showing 3:20. Etched across the glass: "The mirror lies backwardâ€”flip across 12 and 6."'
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
        { at: 85, text: 'The mirror cracks furtherâ€”it is right behind your shoulder!' }
      ],
      escapeMessage:
        'The iron parlor latch snaps free! You wrench the door open as the mirror shatters behind you.'
    },
    {
      id: 3,

  ];
  global.ClockRoomLevels = LEVELS;
})(window);
