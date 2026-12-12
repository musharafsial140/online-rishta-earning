# RoGo Rishta onboarding — QA plan

This checklist covers the first screen, language toggle, and optional location helper. It is a release test plan, not a claim that every device/browser has already been tested.

## Automated checks
- `tests/rishta-onboarding.test.py` checks that Get Started unlocks the form before asynchronous location work begins.
- It checks that geolocation is optional, failures leave manual entry available, address suggestions cover global fields, and only Urdu/English appear in the language selector.
- The PR workflow checks JavaScript syntax and the Firebase Firestore/Storage rules emulators separately.

## Manual device test matrix

| Scenario | Expected result |
| --- | --- |
| First visit, Urdu selected | Welcome screen appears in Urdu; the main form is not shown behind it. |
| Tap English before Get Started | Welcome text switches to English; the rest of the page language selector remains synchronized when available. |
| Tap اردو | Welcome text returns to Urdu and direction becomes RTL. |
| Tap Get Started with location permission already granted | The form opens immediately; location lookup continues without blocking form entry. |
| Tap Get Started and deny location | The form still opens; user can type country, region, district and city manually. |
| Device Location is switched off | Browser may report unavailable location; app must not claim it can turn the phone setting on. |
| Slow/no internet during reverse lookup | Form remains usable; location suggestion may fail without blocking registration. |
| Existing city/region manually entered | Automatic suggestions must not overwrite the user's non-empty values. |
| Manually choose a country (including Pakistan) before location lookup completes | The automatic suggestion must not replace the country the user selected. |
| Change the suggested city | User-entered value remains editable and is submitted as entered. |
| Use My Current Location on the form | Button disables while lookup is running and becomes available again after success/failure. |
| Reload after update | New service-worker shell is installed; if an old screen remains, close/reopen the tab or refresh after the worker activates. |

## Privacy and release checks
- Explain that browser location permission is optional.
- Explain that coordinates are sent to OpenStreetMap's reverse-geocoding service to look up an address.
- Do not request location before a user action.
- Do not block account creation or profile submission when location is denied or unavailable.
- Do not treat reverse-geocoded values as a verified postal address; let the user correct them.
- Verify the Firebase Authentication Authorized Domains setting separately for the preview host. A successful Hosting preview deployment does not automatically authorize sign-in on that temporary domain.
- Test on a real Android browser and at least one desktop browser before release. Check Urdu RTL layout, English LTR layout, keyboard focus, browser permission prompts, and network failure behavior.

## Not covered by this helper
This helper does not enable the phone's Location setting, guarantee a GPS fix, verify addresses, translate the app into all world languages, or guarantee that Firebase sign-in works on a temporary preview domain.
