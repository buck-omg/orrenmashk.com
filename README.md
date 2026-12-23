# orrenmashk.com (v3.0)

Static site for GitHub Pages. Plain HTML, one stylesheet, one script, no external fonts or libraries.

| Page | Purpose |
| --- | --- |
| index.html | Home |
| pages/capabilities.html | What we do |
| pages/disaster-response.html | Field video, lifeline table, weather alerts |
| data/us-states.json | State outlines for the weather alert map (us-atlas, ISC license, see data/US-ATLAS-LICENSE.txt). Alerts are read live from api.weather.gov. |
| pages/government.html | Company data, record of work, research |
| pages/operators.html | Readiness check and operator contact list |
| pages/about.html, pages/contact.html, pages/threat-red-team.html | Company, contact, threat service page |
| pages/operational-functions.html, engagements.html, insights.html | Redirects from the old addresses |

External services: Formspree receives both forms. The weather lookup reads api.weather.gov from the visitor's browser.

Content rules: no SDVOSB language until OrrenMashk Group's own certification is active; no partner or manufacturer named in text without a signed agreement; "uncrewed"; "Veteran" capitalized.

Preview: `python3 -m http.server 8000`, then open http://localhost:8000.
