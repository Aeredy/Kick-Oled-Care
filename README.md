# Kick OLED Care

A Firefox add-on that periodically swaps the video and chat in Kick theater mode and removes static chat UI to reduce OLED burn-in risk.

## Install

- [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/kick-oled/)
- [Version 1.3 unsigned upload package](https://github.com/Aeredy/Kick-Oled-Care/raw/main/dist/kick-oled-1.3.zip) (for AMO submission or temporary testing, not a signed release)

## Packaging

The source includes all required icons. The 1.3 icons are replacements for the missing original source assets. The original signed 1.2 XPI remains in [GitHub Releases](https://github.com/Aeredy/Kick-Oled-Care/releases/tag/V1.2).

To rebuild after editing, zip only manifest.json, content.js, background.js, popup.html, popup.js, and icon16.png, icon32.png, icon48.png, icon128.png. Put the files directly at the archive root. Do not include an enclosing directory, dist, or old signed metadata. Alternatively run `python3 build.py`.

To submit an update, use the existing add-on in the Mozilla Add-ons Developer Hub; retain its Gecko ID and increment the version.

## Temporary testing

Open `about:debugging#/runtime/this-firefox`, load the root manifest or packaged ZIP, visit a Kick stream, and enable theater mode.
