# Magic UI components

Copied from https://github.com/magicuidesign/magicui (MIT, see LICENSE.txt), the source of https://magicui.design.
They are used only by the website's landing page (`src/components/site`), never by the Android/iOS app.
Restyle them with props and `className` from the page. Changes made to the originals:

- `text-reveal`, `scroll-progress`: a `container` prop, because pages here scroll inside a panel, not the window.
- `text-reveal`: colours come from the text colour, and the faint copy of each word is hidden from screen readers.
- `word-rotate`: renders a paragraph instead of an `h1`, so the page keeps a single main heading.
