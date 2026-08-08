# Content Editing Guide

This site has **no admin panel**. The old back-office (`/adm-ads`, `/api/content`,
`/api/upload`, `data/content.json`) was removed. All content is **hardcoded** in one
shared file used by both pages:

> **File:** `lib/site-content.ts`
> **Block:** the `SITE_CONTENT` constant (starts at **line 62**)
> **Theme colors:** the `T` constant (starts at **line 215**)

Both the biolink home (`/`) and the rate card (`/ratecard`) import from this file, so
editing a value here updates it everywhere. Save and redeploy — nothing else to touch.

> ⚠️ **Line numbers below are accurate as of the current file** and shift if you add or
> remove lines. The **field name** (e.g. `followers:`) is the stable anchor — if a line
> number is off, search for the field name inside `SITE_CONTENT`.

---

## 1. Profile — `profile` (lines 63–79)

Shown on the **biolink home** (name, handle, tagline, followers, photo) and the
**rate card hero**.

| What you see | Field | Line |
|---|---|---|
| Handle `@biqhtirrr` | `handle` | **64** |
| Display name "Andien" | `name` | **65** |
| Tagline under the name | `tagline` | **66** |
| Followers count (`222.1K`) | `followers` | **67** |
| TikTok link (biolink "TikTok" button + ratecard) | `tiktokUrl` | **68** |
| "update … (recap …)" text (ratecard) | `updateDate` | **69** |
| About paragraph 1 (ratecard) | `aboutText1` | **70–71** |
| About paragraph 2 (ratecard) | `aboutText2` | **72–73** |
| 3 bullet highlights (ratecard) | `highlights[]` | **75, 76, 77** |

**Profile photo** (biolink avatar + ratecard hero): `profileImage` → **line 210**
(`/image.jpg` = `public/image.jpg`).

---

## 2. Audience demographics — `demographics` (lines 80–84)  ·  *ratecard only*

| What you see | Field | Line |
|---|---|---|
| Gender split (female/male/others) | `gender` | **81** |
| Age buckets | `age` | **82** |
| Location | `location` | **83** |

---

## 3. Pricing packages — `packages[]` (lines 85–145)  ·  *ratecard only*

Four cards in order. Each: `name`, `subtitle`, `price`, `priceNote`, `save` (`""`
hides the badge), `color` (`rose`/`amber`/`purple`/`sky`), `popular` (`true` = ribbon),
`features[]`.

| Card | `price` line |
|---|---|
| Single Video | **90** (`Rp 2.250.000`) |
| Triple Video Package | **106** (`Rp 6.950.000`, `popular: true`) |
| Fifth Video Package | **122** (`Rp 9.500.000`) |
| Custom Video Package | **138** (`Chat Us Now !`) |

---

## 4. Analytics / stats — `analytics` (lines 146–158)  ·  *ratecard only*

| What you see | Field | Line |
|---|---|---|
| Overview image | `overviewImage` | **147** |
| Audience image | `audienceImage` | **148** |
| Monthly views | `monthlyViews` | **149** |
| Monthly likes | `monthlyLikes` | **150** |
| Female audience % | `femaleAudience` | **151** |
| Primary age | `primaryAge` | **152** |
| Top 3 videos | `topVideos[]` | **154, 155, 156** |

---

## 5. Contact — `contact` (lines 159–164)

Drives the **biolink WhatsApp / Instagram buttons** and the ratecard contact section.

| What you see | Field | Line |
|---|---|---|
| Email (ratecard copy button) | `email` | **160** |
| WhatsApp number (biolink "WhatsApp" button → `wa.me/…`) | `whatsapp` | **161** |
| Instagram link (biolink "Instagram" button) | `instagramUrl` | **162** |
| TikTok embed username (ratecard) | `tiktokEmbedId` | **163** |

> The biolink "TikTok" button uses `profile.tiktokUrl` (line **68**), not
> `tiktokEmbedId`.

---

## 6. Brand collab marquee — `brandCollabs[]` (lines 170–209)  ·  *ratecard only*

The moving strip of brand pills **above the "Rate Card" heading**. Grouped per
brand; each brand has a `color`, each video is `{ views, url }`.

| Brand | `color` | Videos in data | Shown |
|---|---|---|---|
| Makarizo | `rose` (pink) | 5 | 5 |
| Mykonos | `purple` | 3 | 2 |
| Gloglow — recap Feb → now | `amber` (gold) | 11 | 3 |

`color` accepts `rose` / `purple` / `amber` / `sky` — the palette lives in
`BRAND_PALETTE` at the top of `app/ratecard/page.tsx`.

### How the list becomes two rows

Order in this array does **not** decide display order. `app/ratecard/page.tsx`:

1. drops everything under **`MIN_VIEWS` = 100K** (9 of the 19 entries today);
2. sorts what's left **largest → smallest**;
3. renders anything over **`HIGHLIGHT_VIEWS` = 200K** as a filled gradient badge,
   the rest as an outlined pill in the same brand color;
4. splits by index — even → row 1, odd → row 2 — so both rows read big → small,
   are the same length, and never share an item.

Sub-100K entries stay in the file on purpose (archive). To show them again, lower
`MIN_VIEWS`; nothing in this file needs to change.

> The animation contract lives in `app/ratecard/page.tsx` (`MARQUEE_COPIES` /
> `MARQUEE_SHIFT`) and `app/globals.css` (`@keyframes marqueeLeft/Right`,
> `.brand-marquee*`). Adding or removing **content** here never touches it.

---

## 7. Theme colors — `T` (lines 215–228)

Pink palette shared by both pages (background gradients, buttons, chips, text).
Change `primary` / `accent` / `text` etc. here to re-skin the whole site.

---

## Images

Static files under `public/`. A value like `/uploads/ov_2jan.png` →
`public/uploads/ov_2jan.png`. To change an image, drop the file into `public/` and
point the field at it with a leading `/`.

> `/api/upload` no longer exists — add images by committing them to `public/`.

---

## After editing

```bash
npm run dev      # preview: http://localhost:3000 (biolink) and /ratecard
npm run build    # production build — run before deploy; catches type errors
```

The `SiteContent` type (top of `lib/site-content.ts`, lines 7–60) enforces the shape:
a mistyped field name or wrong type fails the build before it ships.
