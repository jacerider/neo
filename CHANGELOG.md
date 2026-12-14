# Changelog

## `x-collapse` works on Drupal 11.5

**Accordions, details elements and menus snapped open instead of sliding.** Alpine's Collapse
plugin has to load before Alpine, and did so through a negative library weight, which Drupal 11.5
ignores. The plugin then loaded second, never registered, and Alpine logged "You can't use
[x-collapse] without first installing the Collapse plugin". Both files now ship in
`neo/library.alpine`, plugin first, which orders them on every core version.
`neo/library.alpine.collapse` still works and attaches the same library.

## Uses neo_color 2.0's `neutral` palette

neo's templates, CSS and TypeScript use `neutral-*` utilities and `--color-neutral-*` in place of
`base-*`, and the Tom Select dropdown uses neo_base's renamed `bg-form-item-neutral`. Requires
neo_color `^2` (was `^1`), and needs the matching neo_theme.

## A slide menu can limit how many levels expand inline

**A new `expand_levels` option stops inline expansion after a set number of
levels, so a deeper level slides again.** `expand_depth` expanded every level
from its depth down, so a mobile mega menu that grouped its second level could
not let a third-level item with children of its own open a slide panel; its
grandchildren were listed inline too. `#expand_levels` on the `slide_menu`
element (and `expand_levels` in the options array) caps the band:

- `0`, the default, keeps today's behaviour, expanding every level from the
  expand depth down.
- `1` with an expand depth of `2` groups the second level and slides the third
  again, with its back and view-all rows.

Two fixes in the slide menu script make that third level work:

- A row now opens only its own submenu. It used to look for a submenu anywhere
  beneath it, so a group heading could open its first grandchild's level.
- A level below an inline group no longer opens blank. Its items are now
  wrapped like any other level's, once, however deep the level sits, and the
  group's row stays visible while the level is open.

## Installing `neo` no longer fails when Linkit is not installed yet

**A container without Linkit or Path alias now still compiles.**
`neo.linkit_resolver` took `path_alias.manager` and
`plugin.manager.linkit.substitution` as hard references, so any container that
held `neo` without both modules refused to build, and with it everything on the
site. That happened more often than the declared `linkit` dependency suggests:
`neo` and the modules it depends on depend on each other (`neo` needs
`neo_icon`, which needs `neo_modal` and `neo_config_file`, which need `neo`),
and core works out a dependency list incompletely around such a loop. A fresh
`drush en neo_modal` (or any other module in the loop) installed `neo` without
Linkit or Path alias, and failed. Kernel tests, which install only the modules
they list, failed the same way unless they named both.

- Both references are now optional. Without them, only resolving a path alias
  or a Linkit substitution needs the missing module.
- `neo` now declares its dependency on core's `path_alias`, which the resolver
  has always needed.

## A slide menu's modal title renders its back icon on the server

**The back arrow a slide menu shows in its modal title is now rendered by the
icon renderer, not written as markup in script.** The script used to build an
`<i class="… icon-regular-chevron-left">` itself, which only drew while the
regular icon library rendered as a font and its stylesheet was on the page. The
slide menu now renders its back icon (the menu's own `#back_icon`) into a
`<template class="neo-slide-menu--title-back-icon">` inside the `<nav>`, and the
title clones it, so the arrow is whatever the icon library renders, inline SVG
included. A menu rendered without the template, such as one still in a page
cache, falls back to the old markup.

## Image tokens no longer convert images while the page renders

**Pages could fail with a 502 the first time they were viewed.** With
neo_image installed, `[neo:image:<type>:<args>]` built its neo_image derivative
during the render, and every neo_image style converts to AVIF: a full
re-encode of the source inside the page request. A large source took tens of
seconds and over 100MB, and a few such pages at once had the host kill PHP
workers. Worst was a parameter neo_image does not know: neo_seo asks for
`[neo:image:alt]` beside every share image, and `alt` became a style with no
effect but the conversion, so every page converted its whole original to AVIF.

- A parameter neo_image does not know (`[neo:image:alt]`, `[neo:logo:alt]`) now
  has no value, instead of a URL to an unresized AVIF copy.
- A neo_image style is only named, as the share image already was: neo_image
  builds the derivative when it is first fetched.
- `[neo:image:width:<type>:<args>]` and `:height` are worked out from the
  source through the style, instead of read from the derivative.

## Selected media can be edited from the media library widget

**New submodule `neo_media_library_edit`.** Each item selected in a media
library field widget gets an Edit button. It opens the media item's edit form
in a modal. Saving closes the modal and refreshes the widget's preview, and
anything already typed into the host form stays. The modal hides Delete and
warns that the change applies everywhere the media item is used. The button
shows only to users who may update the media item.

It mirrors core issue #2985168 (merge request !4517), so once core ships the
button, uninstall the submodule and nothing else changes. One departure: the
button is a link rather than core's submit button, so it opens the modal
without posting the host form, and without JavaScript it goes to the media
edit page. Enable it with `drush en neo_media_library_edit`, then export the
site's configuration.

If core ships its own button while the submodule is still installed, the
submodule steps aside: it adds no second button, leaves the media form to core,
and says on the status report that it can be uninstalled.

## Share images are cropped to 1200×630, and never enlarged

**A tall photo was shared as a narrow image.** The `neo_social` style fitted a
share image within 1200×630, so a portrait headshot came out 680×600 or so,
which the social networks then cropped or showed small. It now crops to
1200×630, around each image's focal point where focal_point is enabled. Run
`drush updatedb`: `neo_update_11003` converts a `neo_social` style still as neo
shipped it, and leaves one a site has edited alone. An image smaller than the
card — a 512px logo, or the favicon a page without an image falls back to — is
no longer pushed through the style: `[neo:image]` shares it as it is, rather
than enlarged into the card, blurred and cut. Export the site's configuration
afterwards: the style is config.

## A front page shares its own image, and the logo only when it has none

**`[neo:image]` no longer returns the logo on every front page.** The front
page is now asked for its image like any other page: an image field on its
entity, or what an image alter hook supplies (the first image of an Alchemist
layout, for one). Only when nothing is found does it fall back to the logo, as
it always did. A site whose front page shows a hero image shares that image,
instead of a logo cropped to a share card's shape; a site whose front page has
no image shares its logo as before. No config change.

## Meta tags are built when asked for, and edited in a side panel

**`neo_metatag` adds a "Neo | Meta tags - Side panel" widget.** Metatag's own
widget builds every tag of every group on every entity form, hundreds of
elements with schema_metatag. The new widget shows how many tags the entity
overrides and an "Edit meta tags" button, which builds the form over AJAX
into a side panel over the page. Done keeps the edits, which are saved with
the entity; Cancel, Esc and the backdrop put back what the fields held. An
entity saved without the panel ever opening keeps its overrides as they were.

New metatag fields get the widget. Existing form displays are converted with
`drush neo:metatag:widgets`, in every form mode, keeping each field's weight,
region and sidebar settings; `--dry-run` shows what would change,
`--entity-type` and `--bundle` narrow it, and `--revert` goes back to
metatag's widget. Export the form displays afterwards.

`neo_metatag` now depends on `neo` and builds assets, so run the asset build
after updating, and it requires Drupal 11.3, as `neo` already does.

**The side panel is now `neo`'s, for any container.** A `container` carrying
`#neo_shelf` is laid out as a side panel; see "Shelves" in `CONTEXT.md`. The
inline entity form widget's panels are built on it, with their classes renamed
from `neo-ief-shelf*` to `neo-shelf*`; a theme that styled the old classes
needs the new names.

## A large share image no longer takes its page down

**`[neo:image]` and `[neo:logo]` name the page's share image without building
it.** The neo_social derivative used to be built while the page rendered its
head, so the width and height tokens could read it. A source too large to
convert in one request (a 24.8MB photo on Pantheon) made the whole page answer
502. The derivative is now built when something first fetches it, as any image
style's is, and the width and height tokens are worked out from the source with
the style's own dimension transform. The head is the same: the same URL and the
same dimensions.

## Inline entity forms open in side panels

**The new `neo_inline_entity_form` submodule adds a "Neo | Inline entity form -
Complex" widget that opens each edit and add form in a side panel.** Inline
Entity Form opens a form in a table row under its entity and lets any number be
open at once, at every level, so nested forms became hard to follow. The panel
sits over a dimmed page with a trail of where it belongs ("Menu sections ›
Antipasti › Menu entries"), and a nested form stacks a narrower panel on top.
Done and Cancel stay in the panel's footer. Esc, the close button or a click on
the backdrop cancels, and asks first when something changed. Enter in a text
field presses Done. The panel is presentation only: the form stays where IEF
builds it, inside the parent form, so saving works exactly as before.

The widget also marks rows that are changed but not yet saved, notes that
changes are saved with the parent form, and can give each addable type its own
add button in place of the type select list. Cancelling a new entity now
forgets the entries added inside it; IEF showed them again in the next add form
and saved them. Enable the submodule and switch a field's form widget to use it.

## Share images keep their format

**`[neo:image]` and `[neo:logo]` are now built with the `neo_social` image
style**, which fits the image within 1200×630 in its own format. They were built
with neo_image's styles, which all convert to AVIF — a format Facebook, LinkedIn
and X do not show in link previews, so og:image and twitter:image produced no
preview on any Neo site. The style ships as optional config, and update 11002
adds it to existing sites (export it with the rest of the site's config). A
token with explicit sizing parameters still goes through neo_image; no site uses
one. Without the style, the tokens fall back as before.

## A front page without a slogan is described like any other page

**`[neo:description]` returns the slogan on the front page only when the site
has one.** An empty slogan used to be returned as it was, so a site without one
had no description on its front page even when a module could describe it. It
now carries on to the alter hook (neo_alchemist describes a page by its first
rich text) and the entity, as on every other page. Sites with a slogan are
unchanged.

## Slide menus leave out disabled links

**A slide menu built from a Drupal menu no longer shows disabled links.** The
element walked the loaded tree and rendered every accessible link, but menu
tree parameters and core's manipulators leave disabled links in, and only
core's own renderer (`MenuLinkTree::buildItems()`) skips them. So a mobile
menu over a menu with disabled items showed them to every visitor. The walk
now skips them the same way.

## A config import no longer replaces a site's metatag defaults

**`neo_metatag_install()` skips its writes while syncing.** The install hook
writes every bundled metatag default straight into active config storage,
which is what a fresh install wants. It did the same when neo_metatag arrived
through a config import, where the site's own defaults are being imported in
the same run, so a site that enabled the module that way ended up with the
bundled defaults in place of its own. The hook now returns early when
`$is_syncing` is set; a fresh install behaves exactly as before.

## 1.0.142 — 2026-09-08

- 🐛 fix(access): drop the stray fourth argument to parent::checkAccess()
- 📝 docs(changelog): record the 1.0.141 release
- 📝 docs(changelog): record the 1.0.139 release
- 📝 docs(changelog): record the 1.0.125–1.0.138 releases
- 📝 docs: add CHANGELOG.md and link it from the README

## Inline groups no longer count as a slide level

_Released in 1.0.141 — 2026-09-03._

**Inline groups no longer count as a slide level.** A slide menu whose
active trail ran through an expanded group used to open onto a blank
panel. `navigateTo()` counted every ancestor `<ul>` toward slide depth,
including `.neo-slide-menu--inline` lists that render inside their
parent panel rather than as a slide of their own, so the slider moved
one panel too far and the clipped viewport showed empty space. Expand
depth has rendered those children as grouped headings since `1.0.127`;
`openSubmenu()` and `initMenu()` already skipped the inline lists.
`navigateTo()` now does too, and no longer marks them visible or
`--active` — both are inherited from the panel that contains them.

## The Linkit seam is a service, and the read path resolves through neo's fork

_Released in 1.0.139 — 2026-08-27._

**The Linkit seam is a service, and the read path resolves through neo's
fork.** `neo.linkit_resolver` is declared in `neo.services.yml` with nine
arguments. `NeoLinkitTrait` and `NeoLinkitFormatterTrait` delegate to it
without a signature change. The **link read path** now resolves a stored
uri through neo's fork rather than upstream `LinkitHelper`, so a uri
whose first segment glues a colon to a host no longer resolves to an
entity. `drupal/linkit` became a hard Composer requirement and the inert
module guards came out. The same **link read path** first learned the
`internal:` and `base:` schemes in `1.0.130` — 2026-07-23. See
`docs/adr/0007-the-linkit-seam-becomes-neos-first-service.md`.

`NeoLinkitForkDivergenceTest`, `NeoLinkitFormatterUrlTest`,
`NeoLinkitUserInputTest`, `NeoLinkitEntityFromUriTest` and
`NeoLinkitEntityAttributesTest` are the kernel coverage under `tests/`.
`NeoLinkitUriStringTest` is the unit coverage.

## The quantity plus/minus widget lives in `neo_commerce` now

_Released in 1.0.139 — 2026-08-27._

**The quantity plus/minus widget lives in `neo_commerce` now.** A form
display still pointing at `quantity_plus_minus` loses its field
silently: the add to cart form renders, returns 200, and quietly has no
quantity input. `neo_update_11001()` throws an `UpdateException` naming
every affected display, with the remedy
`composer require jacerider/neo_commerce:^1.0 && drush en neo_commerce`.
A site that never runs the update still sees a `REQUIREMENT_ERROR` from
`neo_requirements()`, listing the same displays. Nothing is installed
automatically.

## Drupal 11.3 is the floor, and the menu-link submit fork survives 11.4

_Released in 1.0.139 — 2026-08-27._

**Drupal 11.3 is the floor, and the menu-link submit fork survives 11.4.**
`core_version_requirement: ^11.3` in `neo.info.yml`. The fork now
installs on `MenuUiHooks::formNodeFormSubmit` rather than the procedural
hook 11.4 removed, which is why the icon stopped being saved. See
`docs/adr/0009-neo-requires-drupal-11-3-and-so-does-the-stack.md`.

`MenuLinkFormHooksTest` pins the fork on both handler names.

## An invalid class list yields no options

_Released in 1.0.139 — 2026-08-27._

**An invalid class list yields no options.** One parser under
`src/Helpers/` sits behind both `getClassList()` methods. A list whose
only line breaks the class key rule still discards the whole list;
callers now receive `[]` instead of NULL, so the link widget's Style
select renders its placeholder instead of fataling the node form. The
class key rule stays overridable per surface. A saved CSS class is
cast to an array before the widget implodes it, so re-opening a link
with the class setting on no longer white-screens either branch. See
`docs/adr/0008-the-class-list-never-generates-a-key-from-a-lines-position.md`.

`ClassListHelperTest` pins the empty return. `ClassListDelegationTest`
pins that each surface still hands in its own rule.

## `neo_table_props()` is deprecated, and still called

_Released in 1.0.139 — 2026-08-27._

**`neo_table_props()` is deprecated, and still called.** The body moved
to `Helpers\TableProps::get()`. The global in `neo.module` is one line
of delegation, deprecated by docblock alone so no notice fires. Removal
waits on a `neo_theme` release. See
`docs/adr/0010-the-table-props-global-is-deprecated-but-never-fires.md`.

`TablePropsDelegationTest` pins the silent deprecation.
`TablePropsShimTest` pins that the global still answers the static.

## Every hook is a class, and the collector stops mistaking a helper for one

_Released in 1.0.139 — 2026-08-27._

**Every hook is a class, and the collector stops mistaking a helper for
one.** The observable half is `neo.skip_procedural_hook_scan: true`.
Without it, core's collector reads `neo_table_props()` as an
implementation of a `hook_table_props` that does not exist. Extension
loading is unaffected, so `neo.module` is still included.

`TokensHooksTest` pins the skip parameter.

## A table column can be pinned to an edge

_Released in 1.0.138 — 2026-08-25._

**The `neo_sticky` table prop offers `none`, `left` and `right`.** Every
Views table style gets a per-column select in the Views UI and a persisted
schema key, the same way `neo_style` and `neo_size` already did.

**It is flagged `'apply' => FALSE` and skipped by the table preprocessor.**
Pinning is cross-column: it implies pinning everything between the target
and the edge and needs a per-column offset, so the class is resolved
downstream rather than stamped per cell. The prop now lives in
`src/Helpers/TableProps.php`.

`TablePropsHelperTest` pins the option map and the apply flag.
`ThemeHooksTest` pins that the preprocessor does not stamp `sticky--left`.

## A foreign style or size value no longer reaches the options-buttons widget

_Released in 1.0.135 — 2026-08-10._

**`NeoOptionsButtonsWidget` now validates style and size against its own
option maps.** Switching widget types in the Manage form display UI leaves
the previous widget's settings behind, filtered by key only, so a shared
key name can carry a foreign value into this widget's settings form,
summary and element. `getStyle()` returns the empty default when the
stored style is not one of ours; `getSize()` returns the widget's default
size when the stored size is not.

## Autocomplete labels survive commas and their own encoding

_Released in 1.0.129 — 2026-07-23 / 1.0.133 — 2026-08-06._

**Both halves are tom-select mangling a label it was handed.** 1.0.129 has
`NeoEntityAutocompleteMatcher` decode HTML entities on the match label
before the results go out, so tom-select's own escaping does not turn an
apostrophe into the literal `&#039;`. Markup for display stays on the
separate `option` key.

**1.0.133 stops tom-select tearing a tag label on a comma.** The widget
now explodes, encodes and splits tags the way Drupal's `Tags` helper
does, seeds the initial options from the input value instead of letting
TomSelect split it, and keeps stored values encoded, decoding them only
for display.

## A vocabulary can require a term description

_Released in 1.0.132 — 2026-07-31._

**`neo_taxonomy` gains a `description_required` third-party setting.** A
"Require Description" checkbox on the vocabulary form persists it, and
the bundle-field hook marks the taxonomy term description base field
required when that vocabulary has asked. The hook clones the base
definition so one vocabulary's setting does not leak into every other.

`TaxonomyHooksTest` pins that the description is required only where the
vocabulary asked; `TaxonomyFormHooksTest` pins the checkbox and the save.

## Slide menus respect link access and bubble their tree's cacheability

_Released in 1.0.131 — 2026-07-28._

**Access is the correctness half; cacheability is the half that decides
whether a cached page shows a link it should not.** The slide menu
element now skips tree elements whose access is denied. Core's
`checkAccess()` keeps those in the tree as an `InaccessibleMenuLink`
whose title is the literal string "Inaccessible", which used to leak a
placeholder row. It collects the access and link cacheability of every
element, including the ones it skips, and merges that metadata with the
element's own cache rather than calling `applyTo()` alone, which would
drop the `config:system.menu.*` tags added in the same loop. Previously
the menu render-cached with no user variance, so the first request to
build it fixed that markup for every later viewer.

`SlideMenuElementTreeWalkTest` pins the skip, the collection and the
merge.

## Three libraries declare the dependencies they were relying on

_Released in 1.0.128 — 2026-07-16._

**`jquery`, `drupal` and `once` are now declared on the libraries that
were already calling them.** The `disable` library gains `once`. The
`autocomplete` library gains all three; it previously only pulled in
Popper, despite the chunk being invoked with `(jQuery, Drupal, once,
Popper)`.

## Slide menus gain an item alter hook and inline mega-menu expansion

_Released in 1.0.127 — 2026-07-15._

**`hook_neo_slide_menu_item_alter` runs once per slide menu item** so a
module can enrich, replace or drop a row (NULL drops it). A row can
carry `content` and render a render array in place of a link.

**Expand depth renders children inline as grouped headings past a given
depth** instead of opening a new slide level. A **special route token**
with children becomes a focusable button, and the **view-all row** is
skipped for it.

`SlideMenuItemBuilderTest` and `SlideMenuControlRowsTest` pin the item
builder, expand depth and control rows. `SlideMenuElementTreeWalkTest`
pins that the alter hook can enrich or drop an item.

## A link can point at a special route token

_Released in 1.0.126 — 2026-07-09._

**`<nolink>`, `<none>` and `<button>` are stored as `route:<nolink>` and
shown back as the bare token.** Treating them as internal paths
URL-encoded the angle brackets into a 404. The widget displays the token
form so the value is not lost on edit. The formatter schema gains
`linkit_profile`.

`NeoLinkitUriStringTest` pins the three tokens becoming `route:` uris.

## A substituted URL keeps its query string and fragment

_Released in 1.0.125 — 2026-05-19 / 1.0.129 — 2026-07-23._

**The substituted URL is built from the entity alone, and therefore
arrives without the stored uri's uri tail.** The **link read path**
re-applies that **uri tail**: 1.0.125 the fragment, 1.0.129 the query
string. Both compose, so a uri carrying `?market=1#hello` keeps both.
The same day's 1.0.130 taught the **link read path** to resolve
`internal:` and `base:` uris the way it already resolved `entity:`
ones, and to refuse an external URL whose scheme colon would otherwise
fatal the entity type manager.

`NeoLinkitFormatterUrlTest` pins the uri tail on a substituted URL.
`NeoLinkitUriStringTest` pins extracting it. `NeoLinkitEntityFromUriTest`
pins the three on-site schemes and the external-URL refusal.

## Releases before 1.0.125 are not recorded

This file starts at `1.0.125` (2026-05-19) deliberately, and the omission
is not a truncation. History below it runs unbroken to `1.0.0` across
more than a year, and reconstructing it honestly would be archaeology
whose early entries would be guesses dressed as record. `1.0.125` is the
line because it is the fragment half of the uri-tail fix whose
query-string half landed in `1.0.129`, so one entry has to reach back
that far regardless. The releases skipped inside the covered range
changed nothing a site can point at: `1.0.140` (five documentation
commits), `1.0.137` (a coding-standard pass), `1.0.136`
(two config-schema declarations plus a docblock — `ee52c6e`,
`a3d6c69`, `e56b037`) and `1.0.134` (one component's border).
