/* =====================================================================
   TheReasonable: all of the presentation's words live in this file.
   Paste your group's text between the quotes. Anything left as ""
   shows as [Missing Submitted Content].
   If your text has a double quote in it, type it as \"
   ===================================================================== */

const CONTENT = {

    // Opening lines. Each one fades in on its own, like ABSTRACT/ON's intro.
    intro: [
        "",
        "",
        "",
    ],

    // Shown at the top of every table's screen during that section.
    sections: {
        act1:  { title: "", summary: "" },   // title: a few words. summary: what happens in Act I.
        act2:  { title: "", summary: "" },
        act3:  { title: "", summary: "" },
        today: { title: "", summary: "" },   // summary: the modern example you compare to.
    },

    // One character per table. The projector shuffles who gets who.
    //   reasoning: how they think in that section ("I ___ because ___")
    //   quote:     a line from the play (for Today, a real example or source)
    //   analysis:  what it shows about people
    //   short:     2 to 4 words for the summary table
    characters: [
        {
            name: "John Proctor",
            who: "",
            act1:  { reasoning: "", quote: "", analysis: "", short: "" },
            act2:  { reasoning: "", quote: "", analysis: "", short: "" },
            act3:  { reasoning: "", quote: "", analysis: "", short: "" },
            today: { reasoning: "", quote: "", analysis: "", short: "" },
        },
        {
            name: "Elizabeth Proctor",
            who: "",
            act1:  { reasoning: "", quote: "", analysis: "", short: "" },
            act2:  { reasoning: "", quote: "", analysis: "", short: "" },
            act3:  { reasoning: "", quote: "", analysis: "", short: "" },
            today: { reasoning: "", quote: "", analysis: "", short: "" },
        },
        {
            name: "Abigail Williams",
            who: "",
            act1:  { reasoning: "", quote: "", analysis: "", short: "" },
            act2:  { reasoning: "", quote: "", analysis: "", short: "" },
            act3:  { reasoning: "", quote: "", analysis: "", short: "" },
            today: { reasoning: "", quote: "", analysis: "", short: "" },
        },
        {
            name: "Mary Warren",
            who: "",
            act1:  { reasoning: "", quote: "", analysis: "", short: "" },
            act2:  { reasoning: "", quote: "", analysis: "", short: "" },
            act3:  { reasoning: "", quote: "", analysis: "", short: "" },
            today: { reasoning: "", quote: "", analysis: "", short: "" },
        },
        {
            name: "Reverend Hale",
            who: "",
            act1:  { reasoning: "", quote: "", analysis: "", short: "" },
            act2:  { reasoning: "", quote: "", analysis: "", short: "" },
            act3:  { reasoning: "", quote: "", analysis: "", short: "" },
            today: { reasoning: "", quote: "", analysis: "", short: "" },
        },
    ],

    // Your answer to the big question.
    answer: {
        repeating: "",   // How is history repeating itself today?
        causes: "",      // What is causing it?
        protect: "",     // How can we protect ourselves?
    },

    // Works cited, one source per line.
    citations: [
        "",
    ],

    // Teleprompter: what you say on each slide.
    script: {
        title: "",
        intro: "",
        characters: "",
        act1: "",
        act1Reasoning: "",
        act2: "",
        act2Reasoning: "",
        act3: "",
        act3Reasoning: "",
        today: "",
        todayReasoning: "",
        summary: "",
        answer: "",
        citations: "",
    },
};
