# Content Editing Guide

This site has **no admin panel**. The old back-office (`/adm-ads`, `/api/content`,
`/api/upload`, `data/content.json`) was removed. All content is **hardcoded** in one
shared file used by both pages:

> **File:** `lib/site-content.ts`
> **Block:** the `SITE_CONTENT` constant (starts at **line 70**)
> **Theme colors:** the `T` constant (starts at **line 231**)

Both the biolink home (`/`) and the rate card (`/ratecard`) import from this file, so
editing a value here updates it everywhere. Save and redeploy, nothing else to touch.

> ⚠️ **Line numbers below are accurate as of the current file** and shift if you add or
> remove lines. The **field name** (e.g. `followers:`) is the stable anchor: if a line
> number is off, search for the field name inside `SITE_CONTENT`.

The design is the "soft blush" look: Fraunces (serif, headings and big numbers, loaded
in `app/layout.tsx` as `--font-fraunces`) over Plus Jakarta Sans (body). `/ratecard`
is a single-page app with three views (`#home`, `#analytics`, `#ratecard`) that all
share the same bottom (Who's watching, top content, Let's work together, footer).
Desktop layout above 760px; below it the phone layout (bottom tab bar with a Book
button, stacked package cards, tap-to-zoom screenshots).

---

## 1. Profile: `profile` (lines 71–91)

Shown on the **biolink home** and the **rate card hero**.

| What you see | Field | Line |
|---|---|---|
| Handle `@andienads_real` | `handle` | **72** |
| Display name | `name` | **73** |
| Tagline (biolink, under the name) | `tagline` | **74** |
| Followers count (hero + biolink) | `followers` | **75** |
| Hero headline, plain part | `headline` | **76** |
| Hero headline, pink italic ending | `headlineAccent` | **77** |
| Total likes (hero + biolink) | `totalLikes` | **78** |
| Average views per video (hero) | `avgViews` | **79** |
| TikTok link (all TikTok buttons) | `tiktokUrl` | **80** |
| "Update … (recap …)" line (hero + analytics evidence) | `updateDate` | **81** |
| About paragraph under the headline | `aboutText1` | **82** |
| Paragraph in "Why brands book …" | `aboutText2` | **84** |
| 3 numbered cards in "Why brands book …" (the 2nd one is also the line next to "Performance at a glance") | `highlights[]` | **87–89** |

Numbers like `245K`, `13,9M`, `~100K`, `2.6M++` count up on load; any prefix/suffix
and comma or dot decimal is kept as written.

**Profile photo** (biolink avatar + rate card hero card): `profileImage` → **line 224**
(`/image2.jpg` = `public/image2.jpg`).

---

## 2. Audience demographics: `demographics` (lines 92–96)  ·  *ratecard only*

The "Who's watching" card with Gender / Age / Location tabs. The sentence under the
title is generated from these numbers.

| What you see | Field | Line |
|---|---|---|
| Gender split (female/male/others) | `gender` | **93** |
| Age buckets | `age` | **94** |
| Location | `location` | **95** |

---

## 3. Pricing packages: `packages[]` (lines 97–157)  ·  *ratecard only*

Each: `name`, `subtitle`, `price`, `priceNote`, `save` (`""` hides the badge),
`color` (not used by the current design), `popular` (`true` = "Most popular" label and
the package selected by default), `features[]`.

A package with **no features** (or `id: "custom"`) is drawn as the dark full-width
card under the others. The selected package fills the WhatsApp message of every
"Book" button. The biolink "View my rate card" button shows the first price that
contains a number.

| Card | `price` line | Current price |
|---|---|---|
| Single Video | **102** | `Rp 1.850.000` |
| Triple Video Package | **118** | `Rp 5.000.000` |
| Fifth Video Package | **134** | `Rp 7.500.000` |
| Custom Video Package | **150** | `Chat Us Now !` |

---

## 4. Analytics / stats: `analytics` (lines 158–172)  ·  *ratecard only*

| What you see | Field | Line |
|---|---|---|
| "Overview" screenshot (Analytics evidence) | `overviewImage` | **159** |
| "Viewers" screenshot (Analytics evidence) | `audienceImage` | **160** |
| Summary line under the Overview screenshot | `overviewCaption` | **165** |
| Summary line under the Viewers screenshot | `audienceCaption` | **166** |
| Monthly views (also biolink "Views / 28d") | `monthlyViews` | **161** |
| Monthly likes | `monthlyLikes` | **162** |
| Female audience % (stat card + hero chip) | `femaleAudience` | **163** |
| Primary age | `primaryAge` | **164** |
| Top 3 videos (`title` shows on #1 only; #1 `views` also on the hero chip) | `topVideos[]` | **168, 169, 170** |

> When you upload new screenshots, update the two captions too: they are typed in by
> hand from what the screenshots show.

---

## 5. Contact: `contact` (lines 173–178)

| What you see | Field | Line |
|---|---|---|
| Email (all "Copy email" buttons + contact line) | `email` | **174** |
| WhatsApp number (all WhatsApp / Book buttons → `wa.me/…`) | `whatsapp` | **175** |
| Instagram link (biolink + contact) | `instagramUrl` | **176** |
| TikTok embed username (not used by the current design) | `tiktokEmbedId` | **177** |

---

## 6. Brand collab marquee: `brandCollabs[]` (lines 184–223)  ·  *ratecard only*

The two moving rows of brand pills under the hero ("Trusted by brands"). Grouped per
brand; each brand has a `color`, each video is `{ views, url }`.

`color` accepts `rose` / `purple` / `amber` / `sky`; the colors live in
`BRAND_PALETTE` at the top of `app/ratecard/page.tsx`.

How the list becomes two rows (`app/ratecard/page.tsx`):

1. drops everything under **`MIN_VIEWS` = 100K** (kept in the file as an archive);
2. sorts what's left **largest → smallest**;
3. splits by index: even → row 1, odd → row 2.

The "… campaign views" and "… videos above 100K" chips are calculated from the same
filtered list.

---

## 7. Theme colors: `T` (lines 231–256)

The soft blush palette shared by both pages. Each key has a comment saying where it is
used. Text colors were picked for at least 4.5:1 contrast on their backgrounds, so
re-check contrast if you change them.

---

## Images

Static files under `public/`. A value like `/uploads/ov_2jan.png` →
`public/uploads/ov_2jan.png`. To change an image, drop the file into `public/` and
point the field at it with a leading `/`.

> `/api/upload` no longer exists: add images by committing them to `public/`.

---

## After editing

```bash
npm run dev      # preview: http://localhost:3000 (biolink) and /ratecard
npm run build    # production build: run before deploy; catches type errors
```

The `SiteContent` type (top of `lib/site-content.ts`, lines 7–68) enforces the shape:
a mistyped field name or wrong type fails the build before it ships.
