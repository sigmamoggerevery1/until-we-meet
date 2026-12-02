/* =====================================================================
   ✏️  THIS IS THE ONLY FILE YOU NEED TO EDIT
   ---------------------------------------------------------------------
   • Change any text between the quotes "like this".
   • Use \n inside text for a new line.
   • Photos go in the "photos" folder next to this file, with the exact
     file names used below (e.g. then.jpg). Missing photos show a
     cute placeholder instead of breaking.
   • To test every gift yourself, open the site with:  ?preview=letmesee
     at the end of the link (change previewKey below to your own secret).
     Preview mode keeps its own progress, so it won't "use up" her gifts.
   ===================================================================== */

window.SITE = {
  // The moment you meet — countdown stops here (Almaty is UTC+5)
  target: "2026-12-12T21:00:00+05:00",
  // Day 1 unlocks at this moment; each next gift unlocks 24h later (midnight Almaty)
  start:  "2026-12-02T00:00:00+05:00",
  timeZone: "Asia/Almaty",

  headline: "Until I'm holding you",
  togetherHeadline: "Together at last 💞",
  footer: "made with love, just for you",

  // Optional secret code she types once to get in. Set to null to turn off.
  // Example: passcode: "0312", passcodeHint: "the day we first talked (DDMM)"
  passcode: null,
  passcodeHint: "",

  // Your secret for testing:  yoursite.com/?preview=letmesee
  previewKey: "letmesee",

  gifts: [
    /* ---------- Day 1 · Dec 2 ---------- */
    {
      type: "reason",
      title: "Reason #1",
      number: 1,
      text: "Because you make even the most ordinary day feel like something worth remembering.\n\nTen days, my love. Every day until I see you, there will be a little surprise waiting for you here. Come back tomorrow 💗",
      bonus: "The way you laugh before you even finish telling the joke."
    },

    /* ---------- Day 2 · Dec 3 ---------- */
    {
      type: "fortune",
      title: "A fortune for you",
      text: "Your lucky number this month is 12.\nSomething tells me you already know why 😉",
      bonus: "You remember the tiny things I say, even the ones I forget I said."
    },

    /* ---------- Day 3 · Dec 4 ---------- */
    {
      type: "thenNow",
      title: "Then & now",
      tall: true, // screenshots: tall polaroids, tap to see full size
      then: { img: "then.jpg" },
      now:  { img: "now.jpg" }
    },

    /* ---------- Day 4 · Dec 5 ---------- */
    {
      type: "scratch",
      title: "Scratch & win",
      prize: "Everything you want at Gold Apple 🍏✨\nYou pick, I pay",
      coupon: "Gold Apple shopping spree: you pick, I pay 🍏",
      bonus: "Talking to you is the easiest thing I've ever done."
    },

    /* ---------- Day 5 · Dec 6 ---------- */
    {
      type: "reason",
      title: "Reason #2",
      number: 2,
      text: "Because when something good happens to me, you're the first person I want to tell. And when something bad happens, you're the only person I want to talk to.",
      bonus: "Your voice when you're sleepy."
    },

    /* ---------- Day 6 · Dec 7 ---------- */
    {
      type: "jigsaw",
      title: "Put us back together",
      img: "puzzle1.jpg",
      grid: 3,
      message: "Every piece of my life fits better with you in it 🧩",
      bonus: "You're beautiful in the way you see the world, not just the way you look (but also the way you look)."
    },

    /* ---------- Day 7 · Dec 8 ---------- */
    {
      type: "fortune",
      title: "Another fortune",
      text: "Prediction: in exactly 4 days, someone is going to look at you and completely forget how to talk.",
      bonus: "You never let distance make us feel far apart."
    },

    /* ---------- Day 8 · Dec 9 ---------- */
    {
      type: "jar",
      title: "A letter in a jar",
      letter: "My love,\n\nI've been thinking about what I want to say to you, and the truth is there's too much for one letter.\n\nThank you for being patient with me, for waiting, for every call that went on way too late. Being apart from you is hard, but loving you has never been hard for a single second.\n\nThree more days. I'm counting them too.",
      signoff: "Yours, always",
      bonus: "You choose me, every day. I don't take that for granted."
    },

    /* ---------- Day 9 · Dec 10 ---------- */
    {
      type: "scratch",
      title: "Scratch again",
      prize: "Unlimited forehead kisses, no expiry date 💋",
      bonus: "The way you say my name."
    },

    /* ---------- Day 10 · Dec 11 ---------- */
    {
      type: "obby",
      title: "An obby, just for you",
      // letters on the giant keyboard keys (Cyrillic works)
      keys: ["Н", "А", "Р", "А"],
      message: "Tomorrow, 21:00.\nNo more screens between us.\nSee you so soon ❤️",
      bonus: "You feel like home."
    },

    /* ---------- The day · Dec 12, unlocks at 21:00 ---------- */
    {
      type: "finale",
      title: "It's time",
      letter: "If you're reading this, the countdown just hit zero.\n\nThat means I'm finally there, or a few steps away from you right now.\n\nPut your phone down.\nCome here. 💞",
      signoff: "I love you",
      bonus: "Every reason on this page, and a thousand more I'll tell you in person."
    }
  ]
};
