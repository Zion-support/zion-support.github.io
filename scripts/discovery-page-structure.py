"""Extract the public Discovery page contract using the standard HTML parser."""

import json
import sys
from html.parser import HTMLParser


FORM_IDS = ("dq", "dq-copy")
COPY_DETAILS_ID = "dq-copy-options"
RESULTS_ID = "dq-results"
CONTROL_TAGS = ("input", "select", "textarea", "button", "fieldset", "object", "output")
MAILBOX = "commercial@ziontechgroup.com"


def text(parts):
    return " ".join("".join(parts).split())


class DiscoveryPage(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.languages = []
        self.headings = []
        self.links = []
        self.forms = []
        self.visible = []
        self.heading = None
        self.form = None
        self.button = None
        self.ignored = []
        self.form_depth = 0
        self.details = []
        self.copy_details = []
        self.results_markers = []
        self.summary = None
        self.explicit_owners = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "template"):
            self.ignored.append(tag)
        if self.ignored:
            return
        values = dict(attrs)
        if values.get("id") == RESULTS_ID:
            self.results_markers.append({
                "tag": tag, "hidden": "hidden" in values, "tabindex": values.get("tabindex"),
                "outsideForm": self.form_depth == 0,
            })
        if tag == "html":
            self.languages.append((values.get("lang") or "").lower())
        elif tag == "link":
            self.links.append(values)
        elif tag == "h1":
            self.heading = []
            self.headings.append(self.heading)
        elif tag == "details":
            details = None
            if values.get("id") == COPY_DETAILS_ID:
                details = {"hidden": "hidden" in values, "open": "open" in values, "summaries": []}
                self.copy_details.append(details)
            self.details.append(details)
        elif tag == "summary" and self.details and self.details[-1] is not None:
            self.summary = []
            self.details[-1]["summaries"].append(self.summary)
        elif tag == "form":
            self.form_depth += 1
            if values.get("id") in FORM_IDS:
                self.form = {
                    "id": values["id"], "method": (values.get("method") or "").lower(),
                    "nested": self.form_depth != 1,
                    "copy_details": any(details is not None for details in self.details),
                    "action_override": "action" in values,
                    "actions": [], "controls": [], "disclosure": [],
                }
                self.forms.append(self.form)
        elif tag in CONTROL_TAGS:
            self.capture_control(tag, values)

    def capture_control(self, tag, values):
        if values.get("form") in FORM_IDS or ("form" in values and self.form is not None):
            self.explicit_owners.append(values.get("form") or "")
        if self.form is None:
            return
        kind = (values.get("type") or ("submit" if tag == "button" else "")).lower()
        if tag == "button" and kind == "submit":
            self.button = []
            self.form["actions"].append({
                "label": self.button, "disabled": "disabled" in values,
                "explicit_submit": (values.get("type") or "").lower() == "submit",
                "override": "formaction" in values or "formmethod" in values,
            })
        elif tag not in ("fieldset", "button"):
            self.form["controls"].append({
                "tag": tag, "type": kind, "name": values.get("name", ""),
                "required": "required" in values, "disabled": "disabled" in values,
            })

    def handle_endtag(self, tag):
        if self.ignored:
            if self.ignored[-1] == tag:
                self.ignored.pop()
            return
        if tag == "h1":
            self.heading = None
        elif tag == "form":
            self.form_depth = max(0, self.form_depth - 1)
            self.form = self.button = None
        elif tag == "details" and self.details:
            self.details.pop()
        elif tag == "summary":
            self.summary = None
        elif tag == "button":
            self.button = None

    def handle_data(self, data):
        if self.ignored:
            return
        self.visible.append(data)
        if self.form is not None:
            self.form["disclosure"].append(data)
        for capture in (self.heading, self.button, self.summary):
            if capture is not None:
                capture.append(data)


page = DiscoveryPage()
page.feed(sys.stdin.read())
page.close()
for form in page.forms:
    form["commercial"] = MAILBOX in text(form.pop("disclosure")).lower()
    for action in form["actions"]:
        action["label"] = text(action["label"])
for details in page.copy_details:
    details["summaries"] = [text(parts) for parts in details["summaries"]]
json.dump({
    "languages": page.languages,
    "headings": ["".join(parts) for parts in page.headings],
    "links": page.links,
    "forms": page.forms,
    "commercial": MAILBOX in "".join(page.visible).lower(),
    "copyDetails": page.copy_details,
    "resultsMarkers": page.results_markers,
    "explicitOwners": page.explicit_owners,
}, sys.stdout)
