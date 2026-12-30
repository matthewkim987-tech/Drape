# Drape

**See how clothes fit, and what they go with, before you buy.**

Drape is a virtual fitting room for online shopping. You build a 3D model of your body from your measurements. Then you add any product from any store, and Drape tells you which size to buy and shows the garment on your model. It also builds outfits from the clothes you already own.

**Live app:** https://matthewkim987-tech.github.io/Drape/

## What it does

### 1. Your body
- Build a model from height and weight, with optional tape-measure numbers (chest, waist, hips, inseam, shoulders, foot length). Blank fields are estimated.
- Choose a masculine or feminine body type, skin tone, eye colour, hairstyle and hair colour. The figure has a face (eyes, brows, nose, lips, ears), anatomy (shoulders, chest, shoulder blades, glutes, knees, calves), hands with fingers and feet with toes.
- Set your usual fit (slim, regular, relaxed).
- Set **your proportions**: where you like jackets and tops to end, for example just above the hip. Drape converts that into the garment length to look for on size charts.
- View the model from any angle: drag to orbit, use the tape-measure dials, or jump to front, side, back, above or below.

### 2. Try a product
- **Fastest:** with the [browser extension](#browser-extension), press **Try on in Drape** on any product page. Drape opens with the photos, sizes and size chart already in, and builds the piece on its own.
- Or paste the product link and add screenshots of the product page (photo and size chart).
- **Build it with Claude** reads the screenshots, works out how the garment is made, and builds it in 3D:
  - the cut: neckline, collar, closure, sleeves, cuffs, hem, pockets, rise and leg shape (skinny through balloon and baggy)
  - the fabric: pattern, colours, weave, sheen
  - real logos and prints, cut from your photo and placed where they sit on the garment
  - contrast stripes and ribbing
- Reads the brand's size chart, including ranges like "38–40", and recommends a size, with a "Why this size" breakdown.
- **How do you want to wear it?** Pick slim, regular, boxy, oversized, longer or cropped, and Drape shows which size gives that look.
- **Outfit proportions slider:** drag the top-to-legs split (for example 40% top / 60% legs). Drape picks the size that lands closest, puts it on your model and draws a red dashed line where it should end. If no size gets there, it says how far off the closest is, and **Preview the exact length** shows the piece cut to your split.
- **Fit map** colours the garment by tightness. **Tape lines** show where you're measured and where your preferred hem line sits.
- If you know your size in a brand, **Fit my model to it** adjusts your measurements to match.

### 3. Closet & outfits
- Add clothes you own from photos, or from a store link and screenshots. Claude builds each one, and you can set the size you own.
- Put items on your model, and see outfits built around the piece you're shopping for, ranked by colour harmony.

## Browser extension

The `extension/` folder is a Chrome extension (works in Chrome, Edge, Brave and Arc). On a clothing product page it adds a **Try on in Drape** button, and the toolbar icon does the same on any page. One click:

1. reads the product name, photos and size options the store publishes (Shopify product data, schema.org product data, the main gallery images);
2. finds the size chart: tables on the page, a size-guide pop-up or page (it opens it for you), or a size-chart image;
3. opens Drape, which builds the piece and recommends your size without any typing.

**Install (until it's on the Chrome Web Store):**

1. Download this repository (**Code → Download ZIP**) and unzip it, or download `drape-extension.zip` and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode** (top right).
3. Click **Load unpacked** and choose the `extension` folder.
4. Pin Drape from the puzzle-piece menu so the icon stays in your toolbar.

The extension only reads a page when you press the button, and sends what it found straight to Drape in your browser. If you've added a Gemini key, Drape then sends the photos and page text to Google to be read; without one, nothing leaves your browser.

Limits: some stores draw their size chart inside a widget that the extension can't read as text. When that happens Drape still builds the piece, and you can add a screenshot of the chart.

## How it works

Drape is a single file, `index.html`, written in plain HTML, CSS and JavaScript:

- **3D:** [three.js](https://threejs.org/) (r128) draws the body, the garments, the lighting and the shadows. Garments are generated from measurements and a style description: lathe-based body pieces, seams, stitching, collars, pockets, buttons, zips and lofted shoes. Fabric textures (denim twill, jersey, ribbing, wool and so on) are drawn procedurally.
- **Sizing:** compares each size's garment or body measurements with yours, scored by your fit preference and length line.
- **Storage:** everything is saved in your own browser (`localStorage`). There is no server and no account. Nothing is uploaded unless you add your own Gemini key, in which case the photos and page text are sent to Google to be read.

## Limitations

- **Two ways to build a product from screenshots.** Inside Claude (claude.ai), "Build it with Claude" uses the viewer's own Claude account. Everywhere else, including this GitHub Pages site, "Build it" runs an **on-device reader** with no account, key or cost: [Tesseract.js](https://tesseract.projectnaptha.com/) reads the size chart, and [CLIP](https://huggingface.co/Xenova/clip-vit-base-patch32) via [Transformers.js](https://huggingface.co/docs/transformers.js) recognises the garment (category, sleeves, neckline, leg shape, pattern, fabric, fit, stripes, logos). Colours come from the photo's pixels, and chest logos are found and cut out automatically. The first use downloads about 90 MB of model files, which the browser then caches. It's less precise than Claude, so check the details it picks.
- The app on its own can't open store links, because browsers block one site from loading another. The browser extension does it for you; without it, screenshots stand in for the link.
- Garments are a close likeness, not a photo: folds are fixed shapes rather than simulated cloth.
- The photo scan on the body step is only a reference image for now. It does not measure you.

## Run it locally

Download `index.html` and open it in a browser. An internet connection is needed to load three.js and the font.

## Roadmap

- [ ] Test the size picks with 10–15 people against sizes they already own
- [x] Browser extension that reads product pages directly, with no screenshots
- [ ] Publish the extension on the Chrome Web Store
- [ ] Shopify app so stores can offer Drape on their own product pages
- [x] Product reading outside Claude (on-device reader)
- [ ] Optional Claude API mode for sharper reading outside Claude
- [ ] Photo-realistic try-on with an AI image model
- [ ] Body measurements from a photo
