# The tells

A tell is a default nobody chose: what a generator puts on a page when nothing told it otherwise.
The same thing chosen on purpose, for this business, and carried well is not a tell, even if it is
listed here. Judge how it is done and whether it belongs, never whether you would have picked it.

Each entry: what it looks like, why it gives the page away, how to confirm it (what to measure in
the browser, what to look for on a screenshot, or a pattern in the code), and the fix. The fix is always exact: a value, a rule,
words drawn from what the page already says, or the element to remove. Never invent a fact about
the business in a fix; when a fix needs one (a real figure, a real photo), say what is needed.

Three levels:

- **Broken or false**: a visitor sees a defect, or the page states something nobody can stand
  behind. Fix before anyone sees the page.
- **Reads as generated**: someone who has seen a few AI-made pages recognises the template within
  seconds, and stops trusting the rest.
- **Finish**: no single one gives the page away; together they make it feel unattended.

A finding can move up or down a level when the page makes it worse or milder (a placeholder phone
number in a demo is finish; on a live shop it is broken). Say why when you move one.

---

## Broken or false

### Proof nobody supplied
**Looks like:** testimonials with a full name and a job title ("Sarah J., Head of Growth"), star
ratings, "4.9/5", "Trusted by 10,000+ teams", a strip of client logos, press quotes, results
("3x more bookings"), pricing tiers, team members.
**Why:** a generator fills a page with the proof pages usually carry. Visitors recognise the round
numbers and the stock names; and invented reviews or figures are false advertising in most places
(the FTC's rule on fake reviews in the US, consumer-protection law in the EU and elsewhere).
**Confirm:** list every figure, rating, quote, logo and name in the copy, then look for where each
one comes from (the request, the project's data, a CMS). If nothing shows it was supplied, it is a
**To check** finding: unverified, never "fake".
**Fix:** ask whether it is real. Until it is confirmed, remove it, and put in its place something
true the page already has: the product doing its job, a guarantee the business really offers, a
real figure from the brief. A section with nothing true to say is removed, not filled.

### Placeholders left in
**Looks like:** lorem ipsum, "Your Company", "John Doe", hello@example.com, "123 Main Street",
"(555) 123-4567", "[Insert testimonial]", picsum or placehold images, links to `#`, last year after
the ©, a browser tab still titled "Vite + React", "React App" or "Create Next App" with the
framework's logo as the icon.
**Why:** it says no one read the page before showing it.
**Confirm:** search the markup for the strings above, image sources on placeholder services,
`href="#"`, anchors whose target id does not exist, the year after ©, the `<title>` and the icon.
**Fix:** the real value, or remove the element. Links point to a real page or section; an icon and
a title that name the business; the © year written by the build, or the current year.

### Broken on screen
**Looks like:** the phone page scrolls sideways; a word sticks out of its pill or button; two
texts drawn on top of each other; an image that does not load; errors in the console; a menu link
that jumps nowhere; no viewport meta, so the phone shows a shrunken desktop page.
**Why:** a page that breaks in the first minute reads as a draft, however it is styled.
**Confirm:** at 390 px, `document.documentElement.scrollWidth` against the viewport width, and the
element that overflows; buttons and pills whose `scrollWidth` exceeds their `clientWidth`; texts
that overlap; images with `naturalWidth` 0; console errors and failed requests; the viewport meta.
Check each on the screenshot before reporting it.
**Fix:** name the cause and the change. Sideways scroll usually comes from a fixed width
(`width: 600px` → `max-width: 100%`), a `100vw` element beside a scrollbar (→ `100%`), a negative
margin, or a decoration placed outside the page (clip its section with `overflow-x: clip`). A word
out of its box: let the box grow with its text (no fixed width or height), or shorten the words.
Missing viewport: `<meta name="viewport" content="width=device-width, initial-scale=1">`.

### Text people cannot read
**Looks like:** pale grey body text, a light accent used for small labels, white text on a
mid-tone button.
**Why:** generated palettes are picked for mood, then nobody checks them; low contrast also makes a
page look washed out on a laptop in daylight.
**Confirm:** compute each text's contrast from its rendered colour and the solid colour behind it
(WCAG 2.2 level AA: 4.5:1, or 3:1 from 24px, or 18.66px bold), and the nearest colour that passes.
Texts on photos and gradients cannot be computed this way: look at them on the screenshots and mark
them **To check**.
**Fix:** the nearest passing colour (text or ground), set once in the page's colour
variables rather than patched element by element. On a photo: a calm part of the picture, or a
soft shade under the words, chosen for that photo.

### No way around on a phone
**Looks like:** the header's links vanish below a width and nothing replaces them; a menu button
that opens nothing; a menu that opens under the page's content.
**Why:** most visitors arrive on a phone; a generator often builds the desktop header, then hides
it.
**Confirm:** at 390 px, whether the header's links are visible or replaced by a menu button; press
it and take a screenshot with the menu open.
**Fix:** a menu button in the header that opens the same links (its `aria-expanded` kept in step),
above the content, closing on a link, on Escape and on a tap outside.

### Keyboard focus you cannot see
**Looks like:** `outline: none` on `:focus` with nothing in its place.
**Why:** whoever moves with the keyboard is lost; it also fails WCAG 2.4.7.
**Confirm:** press Tab through the page and look for a visible focus ring; search the styles for
`outline: none` and `outline: 0`.
**Fix:** `:focus-visible { outline: 2px solid <the accent>; outline-offset: 2px; }`, and remove the
rule that hides it.

### A soft or stretched picture where it matters
**Looks like:** the first screen's photo slightly blurry on a laptop; a product photo squashed.
**Why:** on a screen of density 2, an image shown larger than half its pixels looks like a
painting of itself; generated pages often ship small or upscaled images.
**Confirm:** each large image's `naturalWidth` against its displayed width (under twice is soft on
a density-2 screen), and its natural ratio against its box when there is no `object-fit`; open the
image at full size.
**Fix:** a file at least twice the displayed width (or `srcset` with 1x and 2x files), or show the
image smaller; `object-fit: cover` on a framed image instead of stretching it.

### Fonts asked for, never loaded
**Looks like:** the styles name a typeface the page never loads, so every visitor sees a fallback.
**Why:** a generator writes `font-family: "Satoshi"` and forgets the font itself; the page is
designed in one face and shown in another.
**Confirm:** for each `font-family` the styles name, whether the page loads it (`@font-face`, a font
link) and whether `document.fonts.check('16px "<family>"')` is true. A font installed on your own
computer can hide this: check that the page loads it.
**Fix:** load it (self-hosted `@font-face` with `font-display: swap`, or the provider's link), or
name the face that is really shown.

### The main action out of sight
**Looks like:** the button that does what the visitor came for sits below the first screen on a
laptop or a phone.
**Confirm:** the top of the main button's box against the viewport height, at 1440 × 900 and
390 × 844.
**Fix:** shrink what pushes it down (the headline, the picture, the space above), never the button.

---

## Reads as generated

### The default violet
**Looks like:** indigo, violet or purple accents (the framework defaults `#6366f1`, `#8b5cf6`,
`#7c3aed`, `#a855f7`), purple-to-pink or blue-to-purple gradients on buttons, backgrounds, borders.
**Why:** it is what models reach for when nothing says otherwise; visitors have seen it on
thousands of generated pages.
**Confirm:** the computed colours and gradients of buttons, backgrounds and borders; in the code, `indigo-`, `violet-`,
`purple-`, `from-… to-…` utility classes.
**Fix:** one accent taken from the business itself (its logo, its product, its packaging, its
place), used for the main action and one or two signs; neutrals for the rest. When violet really is
the brand, keep its exact hue and drop the gradient and the glow.

### A gradient-filled headline
**Looks like:** the main title painted with a gradient (`background-clip: text`, `text-transparent`).
**Confirm:** `background-clip: text` or a transparent text fill on a heading.
**Fix:** a solid colour for the title. If one word deserves stress, give it weight, an italic of
the same family, or the accent colour, once.

### Glows, blobs and auroras
**Looks like:** large blurred circles behind the hero (`blur-3xl`, `filter: blur(100px)`), mesh
gradients, a grid or dot pattern fading out, a spotlight following the mouse, light beams.
**Why:** decoration standing in for a picture: it fills the space without saying anything about
the business.
**Confirm:** elements with a large `filter: blur()` or a radial gradient and no content; in the
code, absolutely placed divs with a blur and no content.
**Fix:** remove them. If the first screen then feels empty, it is missing its real picture: the
product, the place, the work. Say which.

### Frosted glass on nothing
**Looks like:** translucent blurred cards over a flat or gradient background.
**Why:** glass only shows when something moves behind it; over a flat colour it is a grey box.
**Confirm:** elements with `backdrop-filter`, and what lies behind each one on the screenshot.
**Fix:** opaque surfaces. Keep the blur only where content really passes behind (a sticky header
over photos).

### The headline that could sell anything
**Looks like:** "Unlock the power of…", "Elevate your…", "Supercharge…", "The all-in-one platform
for…", "X, reimagined", "Where X meets Y", "Built for the future of…", or three poetic words; a
line under it that says the same thing again.
**Why:** cover the logo and it could be a bank, a gym or a note app.
**Confirm:** the first screen at 1440 and 390, logo covered; the headline and the line under it
read against the phrases above.
**Fix:** what it is, for whom, and what it changes, in the business's own nouns. Write the new line
from what the page already says (its products, its figures, its place), and give it in the report.

### Stock words and turns of phrase
**Looks like:** seamless, effortless, robust, cutting-edge, leverage, empower, unleash, streamline,
game-changer, delve; "Whether you're a … or a …"; "It's not just X, it's Y"; one-word sentences in
threes ("Fast. Simple. Powerful."); an em dash in every other sentence.
**Why:** these are the fingerprints readers now associate with generated text.
**Confirm:** search the visible text for the words and turns above, and count the em dashes.
**Fix:** quote each line and give its rewrite: the concrete fact instead of the adjective, two
sentences instead of the dash, the claim the triad was hiding.

### A label over every title
**Looks like:** a small uppercase pill or line of letter-spaced text above each section title
("FEATURES", "HOW IT WORKS"), often opened by a sparkle, a dot or a long dash; a pill above the
headline ("✨ Now in beta", "● New").
**Why:** a generator adds one by reflex because it looks finished; repeated on each section it
says nothing.
**Confirm:** the small uppercase or letter-spaced text right above each section title, and what
opens it (a dash, a line, a sparkle).
**Fix:** keep a label only where it gives a fact the title does not (a date, a place, a step
number); remove the others, and the dash or sparkle before them.

### Emoji used as icons
**Looks like:** 🚀 ✨ ⚡ 🎯 in titles, buttons, feature cards and lists.
**Confirm:** emoji characters in titles, buttons, cards and lists.
**Fix:** remove them, or one icon family in one stroke weight that matches the text beside it.
Often the words are enough.

### The icon-card grid
**Looks like:** three or six cards in a row, each an icon in a tinted rounded square, a bold title
and one line of text, all the same.
**Why:** the most generated section there is; the cards tell, they do not show.
**Confirm:** rows of sibling cards with the same structure, each opening with an icon.
**Fix:** show each point doing its job: a crop of the real screen, the real output, a figure with
its unit, an example before and after. With nothing to show, a short list of sharp sentences beats
the boxes. Cards of different sizes only when their contents differ.

### The template running order
**Looks like:** centred hero with a pill, a headline, a line and two buttons; a logo strip; a
feature grid; numbered steps; a testimonial grid; three pricing tiers with "Most popular"; an FAQ;
a gradient call-to-action band; a four-column footer. In that order, whatever the business.
**Why:** the visitor of a restaurant, a shop or a dentist does not need the sections of a software
launch, and the order shows the page was poured into a mould.
**Confirm:** the page's outline (its sections and headings, in order), beside the screenshots.
**Fix:** name the sections that exist only because landing pages have one, and what this
business's visitor looks for instead (a restaurant: the menu and booking; a shop: the products and
the cart; software: the product working; a place: the place and how to get there). Remove or merge
those sections; move what the visitor came for up.

### "Get started" and "Learn more"
**Looks like:** the same two buttons as every page, whatever the business.
**Fix:** the verb of the real action ("Book a table", "Order the beans", "Start a 14-day trial");
a second button only when it leads somewhere useful and different (see the menu, watch it work).

### A component library in its default clothes
**Looks like:** shadcn/ui, a UI kit, Bootstrap or an effects library shown as it ships: the same
radius, shadows, grey borders and colours; shimmer buttons, animated gradient borders, a marquee of
logos, a bento grid whose cells hold nothing particular.
**Why:** the library is raw material; shown in its default look, the page looks like the library's
demo.
**Confirm:** the code's imports and class names, against the screenshots.
**Fix:** keep the library and dress it: the page's own radius, colour, typefaces and spacing, set
in its theme once. Remove the effects that say nothing about the business.

### The fonts every generator reaches for
**Looks like:** Inter or the system font for everything, one weight scale; or the "distinctive"
picks generated pages now converge on, used without a reason: a serif headline with one italic
word in the accent colour, Space Grotesk, Instrument Serif, Playfair Display, Fraunces, DM Sans,
Bricolage Grotesque.
**Why:** a typeface is the cheapest way to have a voice; the default one says nobody chose.
**Confirm:** the computed `font-family` of headings and body text; the headline on the first
screenshot.
**Fix:** a face that carries this business's character (a craft, a precision, a warmth), at most
two families, and a size scale with real steps between levels. Keep the current one if it was
chosen for a reason the page shows.

### A product shown as a prop
**Looks like:** a dashboard drawn in CSS with random bars and a green "+12.5%"; a chart with no
title, period or axis; a phone with a wrong status bar; a phone shown for a business with no app.
**Why:** visitors know real screens; a fake one makes them doubt everything beside it.
**Confirm:** the screenshots, zoomed in; the markup of the "screen".
**Fix:** a real screenshot of the product. Without one, an honest empty frame with what will go
there in the notes, not in the page. Remove the device when the screen is not the subject.

### Pictures that do not belong
**Looks like:** stock photos of laptops and handshakes, AI images with melted hands or garbled
letters, 3D blobs, an illustration style unrelated to the brand.
**Fix:** real photos of the place, the product, the people, the work; or no picture. An AI image
is kept only when nothing in it is wrong once looked at at full size.

### The row of three figures
**Looks like:** under the hero, three big numbers with tiny labels ("10k+ users · 99.9% uptime ·
24/7 support").
**Why:** a pattern added because heroes have one. True figures the visitor needs deserve a place
where they do work.
**Fix:** when the figures are invented, remove them (see "Proof nobody supplied"). When they are
true, put each one where it decides something: beside the action it supports, in the section it
proves.

### One motion for everything, or none
**Looks like:** every block fades up the same way as you scroll; every card grows on hover;
`transition: all` everywhere; or the opposite, a page where nothing answers the pointer.
**Why:** the same reveal on each block is a library's default, not a choice; and a page that never
answers feels like a picture of a page.
**Confirm:** in the code, how many blocks appear on scroll and in how many ways, `:hover` rules that
scale, `transition: all`. A screenshot does not show motion: unless you watched it, mark what
depends on it **To check**.
**Fix:** reveal what gains from arriving (a list item after item, the product), differently by
role; leave titles and text in place. On hover, only what is clickable answers, with a change that
says "you can press this" (a lift, a colour), on named properties (`transition: transform 160ms,
background-color 160ms`). Add `@media (prefers-reduced-motion: reduce)` with a calm version.

---

## Finish

### A word alone on the last line
**Looks like:** a title or a paragraph whose last line holds one short word.
**Confirm:** on the screenshots, titles and paragraphs whose last line holds one short word (a
long word closing a big title can stay).
**Fix:** `text-wrap: balance` on titles; for paragraphs, a non-breaking space between the last two
words (`text-wrap: pretty` helps but is not in every browser yet).

### Short labels on two lines
**Looks like:** a button, a tab or a menu link whose two or three words break onto two lines.
**Confirm:** buttons, tabs and menu links whose rendered height is two lines of text.
**Fix:** `white-space: nowrap` with a box that sizes to its text, or a shorter label.

### Neighbours that do not match
**Looks like:** two buttons side by side at different heights, or one round and one square; the
same action twice on the first screen (in the header and under the headline), in two sizes.
**Confirm:** the rendered height and radius of buttons side by side; the same action twice on the
first screen.
**Fix:** one height and one shape for neighbours; the header keeps its action and the first screen
carries another, or the same action appears once.

### Nested corners that do not follow each other
**Looks like:** a button inside a rounded bar, an image inside a rounded card, whose corner is
rounder or sharper than its container's.
**Why:** corners that share a centre look made; the eye catches the mismatch without naming it.
**Confirm:** the computed `border-radius` of a rounded element, of the rounded box around it, and
the gap between them.
**Fix:** inner radius = outer radius minus the gap between them (a 16px bar with a 6px padding
holds a 10px button).

### Icons that do not sit with their words
**Looks like:** a thin icon beside bold text, an icon riding above the middle of the letters, two
icon families on one page.
**Fix:** one family, a stroke weight matching the text's weight, the icon's size about the text's
cap height to its line height, centred on the text (`align-items: center`).

### Too many values for one thing
**Looks like:** five corner radii, four greys for body text, six shadows, a dozen font sizes.
**Why:** each section was generated on its own; the page has no system.
**Confirm:** count the distinct corner radii, shadows, font sizes and text colours in the computed
styles or the stylesheet.
**Fix:** a short set of variables (two or three radii, two text colours, one or two shadows, a size
scale) and every value moved onto them; give the set in the report.

### Everything in a box
**Looks like:** every block a rounded card with a border and a shadow, cards inside cards.
**Fix:** let text and lists sit on the page; keep boxes for what is a thing (a product, a plan, a
form).

### The phone as a stacked desktop
**Looks like:** a giant title breaking word by word, six cards stacked into an endless column, an
action that only appears on hover, text touching the screen's edge.
**Confirm:** the 390 screenshots; text whose box starts less than 16px from the screen's edge.
**Fix:** for each section, what changes on a phone: a smaller title size (`clamp()`), a row turned
into a swipe with the next card peeking, an action always visible on touch screens
(`@media (hover: none)`), a side padding of at least 16px.

### Copy that describes the layout
**Looks like:** "Explore our features below", "Here's how it works", "Scroll to learn more", a
sentence under each title repeating it.
**Fix:** remove it; the layout already says it. Error messages, warnings and legal lines stay.

### Formats that change
**Looks like:** a date written two ways, prices with and without decimals, a phone number in two
formats, a currency sign placed differently.
**Fix:** one format for each, the one the page's language and country use.

### Built in the visitor's browser
**Looks like:** the Tailwind Play CDN script or Babel standalone in the page.
**Why:** both are made for trying things out; in production they slow the first screen and
print warnings.
**Confirm:** a `cdn.tailwindcss.com` script or Babel standalone in the page.
**Fix:** build the CSS (Tailwind's CLI or the project's bundler) and ship plain JavaScript.
