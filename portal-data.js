/* =====================================================================
   BURLINGTON ARCADE — WHAT THE YAEL AND CASSANDRA PAGES LIST

   To add a PDF:
     1. Put the PDF in assets/ (for example assets/clients/tom-ford/).
        Keep it under 25 MB.
     2. Add one line to the right "files" list below:
        { title:"Rendering, white awning", file:"assets/clients/tom-ford/tom-ford-rendering.pdf", date:"July 2026" },
     3. Push from GitHub Desktop.

   The "sent" lines under each client only say what the architects
   delivered, so you know which PDFs belong there.
   ===================================================================== */
window.PORTAL = {

  clients: [
    { slug:"tom-ford", name:"Tom Ford",
      sent:["July 2026: layout plan (LOD) and a rendering with a white awning"],
      files:[] },
    { slug:"ysl", name:"YSL",
      sent:["May to June 2026: layout plans (LOD) for Retail 2 and Retail 3, and a rendering with a white awning",
            "October 2026: Retail 3 plan confirmed for YSL"],
      files:[] },
    { slug:"elyse-walker", name:"Elyse Walker",
      sent:["August 2026: store rendering in the townhouse and an updated townhouse layout plan (LOD)"],
      files:[] },
    { slug:"elie-saab", name:"Elie Saab",
      sent:["October 2026: layout plans (LOD) for Retail 3 and Retail 6, and a rendering in Retail 3"],
      files:[] },
    { slug:"david-webb", name:"David Webb",
      sent:["October 2026: two-floor rendering in the townhouse"],
      files:[
        { title:"Pitch deck with David Webb storefronts", file:"assets/clients/david-webb/2026-10-26_david-webb.pdf", date:"26 October 2026" }
      ] },
    { slug:"revolve", name:"Revolve",
      sent:["October 2026: rendering in the townhouse"],
      files:[] },
    { slug:"miu-miu", name:"Miu Miu",
      sent:["October 2026: rendering in parcel 3"],
      files:[
        { title:"Miu Miu", file:"assets/clients/miu-miu/2026-10-26_miu-miu.pdf", date:"26 October 2026" }
      ] }
  ],

  /* Cassandra > Latest Exports (every PDF we have sent, branded and unbranded). Newest first.
     Yael does not see this list; she gets only the unbranded deck, from "latest" below. */
  exports: [
    { title:"ARCOM presentation, 20 November 2026", file:"assets/150-worth-avenue-arcom-presentation-2026-11-20.pdf", view:"deck/", date:"20 November 2026" },
    { title:"Presentation, 16 November 2026", file:"assets/150-worth-avenue-presentation-2026-11-16.pdf", view:"deck/?d=2026-11-16", date:"16 November 2026" },
    { title:"Presentation, 11 November 2026", file:"assets/150-worth-avenue-presentation-2026-11-11.pdf", view:"deck/?d=2026-11-11", date:"11 November 2026" },
    { title:"Pitch deck, unbranded, with plans", file:"assets/2026-10-26_Burlington_pitch_deck_unbranded.pdf", view:"deck/", date:"26 October 2026" },
    { title:"Pitch deck, with plans", file:"assets/2026-10-19_Burlington_pitch_deck.pdf", date:"19 October 2026" },
    { title:"Landscaping set (42 pages)", file:"assets/2026-10-13_Burlington_landscaping.pdf", date:"13 October 2026" }
  ],

  /* Yael's two big buttons ("deck" and "floorplan"). Only unbranded files go here.
     When there is a new deck or a floor plan, put the PDF in assets/ and change "file" and "date".
     An empty "file" shows the button as "Coming soon". */
  latest: [
    { key:"floorplan", label:"Latest floor plan", file:"", date:"" },
    { key:"deck", label:"Pitch deck, unbranded, from the architects", note:"Pitch deck, unbranded", file:"assets/2026-10-26_Burlington_pitch_deck_unbranded.pdf", view:"deck/", date:"26 October 2026" }
  ],

  /* The presentation viewer (deck/). It shows the slides as pictures in assets/deck-2026-11-20-arcom/
     (slide-01.jpg ...), made from the PDF below, plus slides.js in the same folder, which
     holds each slide's text so the search box can jump straight to a slide by word.
     For a new deck: ask Claude to make the slide pictures and the slides.js search file,
     then change pdf, slides, count and date here, and add the old deck to "decks" below
     (deck/?d=<key> opens it). */
  presentation: {
    title:"ARCOM presentation, 20 November 2026", pdf:"assets/150-worth-avenue-arcom-presentation-2026-11-20.pdf",
    slides:"assets/deck-2026-11-20-arcom/", search:"assets/deck-2026-11-20-arcom/slides.js", count:11, date:"20 November 2026"
  },

  /* Earlier presentations, still reachable at deck/?d=2026-11-11 and so on. The newest one
     above does not need to be listed here too. */
  decks: {
    "2026-12-01-arcom": { title:"ARCOM hearing deck, 1 December 2026", pdf:"assets/150-worth-avenue-2026-12-01-arcom.pdf", slides:"assets/deck-2026-12-01-arcom/", search:"assets/deck-2026-12-01-arcom/slides.js", count:68, date:"1 December 2026" },
    "2026-11-23-full": { title:"Full project deck, 23 November 2026", pdf:"assets/150-worth-avenue-2026-11-23-full.pdf", slides:"assets/deck-2026-11-23-full/", search:"assets/deck-2026-11-23-full/slides.js", count:80, date:"23 November 2026" },
    "2026-11-17-gallery": { title:"Renderings and before/after, 17 November 2026", pdf:"assets/150-worth-avenue-2026-11-17-gallery.pdf", slides:"assets/deck-2026-11-17-gallery/", search:"assets/deck-2026-11-17-gallery/slides.js", count:30, date:"17 November 2026" },
    "2026-10-30-restyled": { title:"Restyled full deck, 30 October 2026", pdf:"assets/150-worth-avenue-2026-10-30-restyled.pdf", slides:"assets/deck-2026-10-30-restyled/", search:"assets/deck-2026-10-30-restyled/slides.js", count:59, date:"30 October 2026" },
    "2026-11-16": { title:"Presentation, 16 November 2026", pdf:"assets/150-worth-avenue-presentation-2026-11-16.pdf", slides:"assets/deck-2026-11-16/", search:"assets/deck-2026-11-16/slides.js", count:75, date:"16 November 2026" },
    "2026-11-11": { title:"Presentation, 11 November 2026", pdf:"assets/150-worth-avenue-presentation-2026-11-11.pdf", slides:"assets/deck-2026-11-11/", count:60, date:"11 November 2026" }
  },

  /* The "Draft presentations" shelf on the home page, newest first. Each key must also be in
     "decks" above. To add one: make its slides (ask Claude), add it to "decks", then add a line
     here with a short plain description. Held back on purpose, not on the site:
     the INTERNAL Before/After Bakery deck; ARCOM 1 Dec pages 25, 26, 69, 70;
     Full deck 23 Nov pages 47, 48 (photo with a person, Colony planting notes). */
  drafts: [
    { key:"2026-12-01-arcom", name:"ARCOM hearing deck", date:"1 Dec 2026",
      about:"For the 18 December hearing: garage entrance, south parapet, cooling tower, landscape." },
    { key:"2026-11-23-full", name:"Full project deck", date:"23 Nov 2026",
      about:"History, Worth Avenue facade, the Via and atrium, variances, parking, appendix." },
    { key:"2026-11-17-gallery", name:"Renderings and before/after", date:"17 Nov 2026",
      about:"The rendered views, the cooling tower, and the east entrance before and after." },
    { key:"2026-10-30-restyled", name:"Restyled full deck", date:"30 Oct 2026",
      about:"The 30 October version, restyled, with the colored use plans and floor plans." }
  ]
};
